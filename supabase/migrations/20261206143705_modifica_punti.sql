-- =====================================================================
-- FantaD - Modifica manuale dei punti (card US_FD_27, FD-RF-27,
-- UC-FD-08)
--
-- Contenuto:
--   1. classifica_lega: ogni riga porta anche l'id dell'utente
--   2. modifica_punti: il Presidente corregge i punti di un partecipante
--   3. la modifica diretta di punteggio_totale non è più permessa
--
-- Dall'app si chiama solo con supabase.rpc. I messaggi dei controlli sono
-- quelli del RAD (UC-FD-08, passi 4.a, 4.b e 4.c).
-- =====================================================================


-- =====================================================================
-- 1. CLASSIFICA DI LEGA CON L'ID DELL'UTENTE
-- Come prima (migrazione 20261205120141), più 'utente_id' in ogni riga: serve
-- all'app per dire a modifica_punti di chi sono i punti da correggere.
-- Nessun campo di prima è stato tolto né rinominato.
-- =====================================================================

create or replace function public.classifica_lega(p_lega_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  -- una lega che non esiste si comporta come una lega altrui
  if not public.e_partecipante(p_lega_id) then
    raise exception 'Solo i partecipanti della lega possono consultare la classifica'
      using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'lega', l.nome,
      'ultima_giornata', (
        select max(g.numero)
        from public.giornata_di_lega g
        where g.lega_id = l.id and g.stato = 'conclusa'
      ),
      'data_aggiornamento', l.data_aggiornamento_classifica,
      'presidente', public.e_presidente(l.id),
      'classifica', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'posizione', c.posizione,
            'utente_id', c.utente_id,
            'partecipante', c.nome_utente,
            'nome_squadra', c.nome_squadra,
            'punti_totali', c.punteggio_totale,
            'sono_io', c.utente_id = (select auth.uid())
          )
          order by c.posizione, c.nome_utente
        )
        from public.classifica_di_lega c
        where c.lega_id = l.id
      ), '[]'::jsonb)
    )
    from public.lega l
    where l.id = p_lega_id
  );
end;
$$;


-- =====================================================================
-- 2. MODIFICA MANUALE DEI PUNTI (ModificaPuntiControl)
-- Solo il Presidente della lega, solo per un utente che partecipa alla lega.
-- Passo 4 del caso d'uso, in quest'ordine:
--   4.a vuoto
--   4.b non multiplo di 0,5 (una cifra decimale pari a 0 o 5)
--   4.c fuori da -100 ... 2000 (il segno meno dei messaggi è U+2212)
-- Salva il valore nel totale (resta valido anche dopo le pubblicazioni
-- successive, che vi aggiungono i punti della giornata), aggiorna la data
-- della classifica e restituisce la classifica già ricalcolata e riordinata,
-- nello stesso formato di classifica_lega. Tutto o niente.
-- Dall'app: supabase.rpc('modifica_punti', { p_lega_id, p_utente_id, p_punteggio })
-- =====================================================================

create function public.modifica_punti(
  p_lega_id uuid,
  p_utente_id uuid,
  p_punteggio numeric
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_partecipazione uuid;
begin
  if not public.e_presidente(p_lega_id) then
    raise exception 'Solo il Presidente di Lega può modificare i punti'
      using errcode = '42501';
  end if;

  -- il blocco sulla riga mette in fila due modifiche dello stesso partecipante
  select id into v_partecipazione
  from public.partecipazione
  where lega_id = p_lega_id and utente_id = p_utente_id
  for no key update;

  if v_partecipazione is null then
    raise exception 'L''utente non partecipa alla lega';
  end if;

  if p_punteggio is null then
    raise exception 'Inserisci un valore per i punti';
  end if;

  if p_punteggio * 2 <> trunc(p_punteggio * 2) then
    raise exception 'Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5';
  end if;

  if p_punteggio < -100 or p_punteggio > 2000 then
    raise exception 'Il punteggio deve essere compreso tra −100 e 2000';
  end if;

  update public.partecipazione
  set punteggio_totale = p_punteggio
  where id = v_partecipazione;

  update public.lega
  set data_aggiornamento_classifica = now()
  where id = p_lega_id;

  return public.classifica_lega(p_lega_id);
end;
$$;

revoke execute on function public.modifica_punti(uuid, uuid, numeric) from public, anon;
grant execute on function public.modifica_punti(uuid, uuid, numeric) to authenticated;


-- =====================================================================
-- 3. SOLO ATTRAVERSO modifica_punti
-- Come per le schede e la selezione delle partite, il totale non si cambia
-- più con un update diretto. pubblica_giornata e modifica_punti sono
-- security definer: non sono toccate. Il nome della squadra resta
-- modificabile dal partecipante e dal Presidente.
-- =====================================================================

revoke update (punteggio_totale) on public.partecipazione from authenticated;
