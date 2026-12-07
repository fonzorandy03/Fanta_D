-- =====================================================================
-- FantaD - Invito via email spedito dal database (UC "Invito e adesione alla lega")
--
-- Sostituisce la funzione Edge leghe: l'app chiama public.invia_invito_email,
-- che riusa prepara_invio_invito e conferma_invio_invito, spedisce l'email con
-- una chiamata HTTP sincrona e registra l'invito solo se il servizio email
-- accetta il messaggio.
--
-- Contenuto:
--   1. Estensione http e configurazione degli invii (schema privato)
--   2. invia_invito_email
--
-- La configurazione non è nella migrazione: online si inserisce la modalità
-- 'resend' (con la chiave in Vault), in locale la modalità 'mailpit'.
-- Vedi supabase/README.md.
-- =====================================================================


-- =====================================================================
-- 1. ESTENSIONE E CONFIGURAZIONE
-- =====================================================================

create extension if not exists http with schema extensions;

create table privato.configurazione_inviti (
  chiave text primary key
    check (chiave in ('modalita', 'mailpit_url', 'mittente', 'link_base')),
  valore text not null
);

revoke all on privato.configurazione_inviti from public, anon, authenticated;


-- =====================================================================
-- 2. INVIO DELL'INVITO
-- Dall'app: supabase.rpc('invia_invito_email', { p_lega_id, p_email })
--
-- Errori sollevati (la transazione si annulla, la prenotazione non resta):
--   42501 sessione_richiesta, P2020 email_non_valida, P2021 presidente_richiesto,
--   P2022 destinatario_assente, P2023 invito_duplicato
-- Esiti restituiti con la prenotazione mantenuta, così un nuovo tentativo
-- riusa lo stesso id e la stessa chiave di idempotenza:
--   { "id_invito": "<uuid>" }   invito spedito e registrato
--   { "codice": "invio_fallito" | "presidente_richiesto" | "invito_duplicato" }
-- Una chiamata HTTP tiene occupata la connessione fino a 10 secondi.
-- =====================================================================

create function public.invia_invito_email(p_lega_id uuid, p_email text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_utente      uuid := auth.uid();
  v_email       text := lower(trim(coalesce(p_email, '')));
  v_modalita    text;
  v_mailpit     text;
  v_mittente    text;
  v_link_base   text;
  v_chiave      text;
  v_prenotazione jsonb;
  v_id          uuid;
  v_oggetto     constant text := 'Invito a una lega FantaD';
  v_testo       text;
  v_parti       text[];
  v_richiesta   extensions.http_request;
  v_risposta    extensions.http_response;
  v_spedita     boolean := false;
  v_errore      text;
begin
  if v_utente is null then
    raise exception using errcode = '42501', message = 'sessione_richiesta';
  end if;

  if char_length(v_email) > 100
     or v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception using errcode = 'P2020', message = 'email_non_valida';
  end if;

  select valore into v_modalita  from privato.configurazione_inviti where chiave = 'modalita';
  select valore into v_mailpit   from privato.configurazione_inviti where chiave = 'mailpit_url';
  select valore into v_mittente  from privato.configurazione_inviti where chiave = 'mittente';
  select valore into v_link_base from privato.configurazione_inviti where chiave = 'link_base';
  select decrypted_secret into v_chiave from vault.decrypted_secrets where name = 'resend_api_key';

  -- senza configurazione completa non si prenota niente
  if v_mittente is null
     or v_modalita is null
     or (v_modalita = 'mailpit' and v_mailpit is null)
     or (v_modalita = 'resend' and v_chiave is null)
     or v_modalita not in ('mailpit', 'resend') then
    return jsonb_build_object('codice', 'invio_fallito');
  end if;

  v_prenotazione := public.prepara_invio_invito(v_utente, p_lega_id, v_email);
  v_id := (v_prenotazione ->> 'id')::uuid;
  v_testo := 'Hai ricevuto un invito a una lega FantaD. Apri l’invito nell’app: '
    || coalesce(v_link_base, 'fantad://invito/') || v_id;

  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '10');

    if v_modalita = 'mailpit' then
      -- "FantaD <inviti@fantad.local>" -> nome e indirizzo
      v_parti := regexp_match(v_mittente, '^\s*"?(.*?)"?\s*<([^<>]+)>\s*$');
      v_richiesta := (
        'POST',
        rtrim(v_mailpit, '/') || '/api/v1/send',
        array[]::extensions.http_header[],
        'application/json',
        jsonb_build_object(
          'From', case when v_parti is null
                       then jsonb_build_object('Email', trim(v_mittente))
                       else jsonb_build_object('Name', v_parti[1], 'Email', v_parti[2]) end,
          'To', jsonb_build_array(jsonb_build_object('Email', v_prenotazione ->> 'email')),
          'Subject', v_oggetto,
          'Text', v_testo
        )::text
      )::extensions.http_request;
    else
      v_richiesta := (
        'POST',
        'https://api.resend.com/emails',
        array[
          extensions.http_header('Authorization', 'Bearer ' || v_chiave),
          extensions.http_header('Idempotency-Key', 'fantad-invito/' || v_id)
        ],
        'application/json',
        jsonb_build_object(
          'from', v_mittente,
          'to', jsonb_build_array(v_prenotazione ->> 'email'),
          'subject', v_oggetto,
          'text', v_testo
        )::text
      )::extensions.http_request;
    end if;

    v_risposta := extensions.http(v_richiesta);
    v_spedita := v_risposta.status between 200 and 299;
  exception when others then
    v_spedita := false;
  end;
  perform extensions.http_reset_curlopt();

  if not v_spedita then
    return jsonb_build_object('codice', 'invio_fallito');
  end if;

  -- l'email è partita: un errore qui non deve cancellare la prenotazione
  begin
    perform public.conferma_invio_invito(v_utente, v_id);
  exception when others then
    v_errore := sqlstate;
  end;

  if v_errore is not null then
    return jsonb_build_object('codice', case v_errore
      when 'P2021' then 'presidente_richiesto'
      when 'P2023' then 'invito_duplicato'
      else 'invio_fallito' end);
  end if;

  return jsonb_build_object('id_invito', v_id);
end;
$$;

revoke execute on function public.invia_invito_email(uuid, text) from public, anon;
grant execute on function public.invia_invito_email(uuid, text) to authenticated;
