-- US_FD_24: adesione a una lega tramite invito (FD-RF-24, UC-FD-05 passi 5-8, 7.a, 6.a1)

-- ---------------------------------------------------------------------
-- Stato intermedio: dopo "Accetta invito" la richiesta resta in attesa di
-- approvazione finché il Presidente non decide (UC-FD-05 passi 8 e 9)
-- ---------------------------------------------------------------------
alter table public.invito drop constraint invito_stato_check;
alter table public.invito add constraint invito_stato_check
  check (stato in ('inviato', 'in_attesa_approvazione', 'accettato', 'rifiutato', 'scaduto', 'annullato'));

-- Il destinatario risponde solo con rispondi_invito: un update diretto
-- salterebbe il controllo della scadenza e la notifica al Presidente.
drop policy "invito: il destinatario risponde" on public.invito;

-- ---------------------------------------------------------------------
-- Gestione Notifiche (SDD; GestioneNotificheControl nel RAD, FD-RF-39)
-- Non è chiamabile dall'app: la usano solo le funzioni del database.
-- ---------------------------------------------------------------------
create function public.crea_notifica(p_utente_id uuid, p_messaggio varchar)
returns void
language sql security invoker set search_path = ''
as $$
  insert into public.notifica (utente_id, messaggio, data_invio, letta)
  values (p_utente_id, p_messaggio, now(), false);
$$;

revoke execute on function public.crea_notifica(uuid, varchar) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Apertura del link (UC-FD-05 passo 6 e 6.a1)
-- security definer: la RLS nasconde all'invitato Presidente, regolamento e
-- partecipanti. Per questo il controllo sul destinatario è esplicito.
-- Restituisce null se l'invito non è valido: senza eccezione, così il
-- passaggio a 'scaduto' resta salvato.
-- ---------------------------------------------------------------------
create function public.leggi_invito(p_invito_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_utente uuid := (select auth.uid());
  v_invito public.invito%rowtype;
begin
  if v_utente is null then
    raise exception 'Utente non autenticato';
  end if;

  -- for update: due risposte contemporanee non passano entrambe
  select * into v_invito
  from public.invito
  where id = p_invito_id and destinatario_id = v_utente
  for update;

  if not found or v_invito.stato <> 'inviato' then
    return null;
  end if;

  -- valido fino a 7 giorni esatti, con l'ora del database
  if v_invito.data_invio < now() - interval '168 hours' then
    update public.invito set stato = 'scaduto' where id = v_invito.id;
    return null;
  end if;

  -- dettagli della lega come nel mockup FD-MU-10
  return (
    select jsonb_build_object(
      'nome_lega', l.nome,
      'presidente', u.nome_utente,
      'girone', g.nome,
      'bonus_gol', r.bonus_gol,
      'malus_ammonizione', r.malus_ammonizione,
      'bonus_pronostico_esatto', r.bonus_pronostico_esatto,
      'partecipanti', (select count(*) from public.partecipazione where lega_id = l.id)
    )
    from public.lega l
    join public.girone g on g.id = l.girone_id
    join public.regolamento r on r.lega_id = l.id
    join public.partecipazione p on p.lega_id = l.id and p.ruolo = 'presidente'
    join public.utente u on u.id = p.utente_id
    where l.id = v_invito.lega_id
  );
end;
$$;

revoke execute on function public.leggi_invito(uuid) from public, anon;
grant execute on function public.leggi_invito(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Risposta all'invito (UC-FD-05 passi 7-8 e 7.a)
-- Cambio di stato e notifica nella stessa transazione. Restituisce il nuovo
-- stato, oppure null se l'invito non è valido.
-- ---------------------------------------------------------------------
create function public.rispondi_invito(p_invito_id uuid, p_accetta boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_stato      text;
  v_presidente uuid;
  v_messaggio  text;
begin
  if p_accetta is null then
    raise exception 'Risposta mancante';
  end if;

  -- stessi controlli dell'apertura del link; la riga resta bloccata
  if public.leggi_invito(p_invito_id) is null then
    return null;
  end if;

  v_stato := case when p_accetta then 'in_attesa_approvazione' else 'rifiutato' end;

  update public.invito set stato = v_stato where id = p_invito_id;

  select p.utente_id,
         format('%s ha %s l''invito alla lega "%s".',
                u.nome_utente,
                case when p_accetta then 'accettato' else 'rifiutato' end,
                l.nome)
    into v_presidente, v_messaggio
  from public.invito i
  join public.lega l on l.id = i.lega_id
  join public.utente u on u.id = i.destinatario_id
  join public.partecipazione p on p.lega_id = i.lega_id and p.ruolo = 'presidente'
  where i.id = p_invito_id;

  perform public.crea_notifica(v_presidente, v_messaggio::varchar);

  return v_stato;
end;
$$;

revoke execute on function public.rispondi_invito(uuid, boolean) from public, anon;
grant execute on function public.rispondi_invito(uuid, boolean) to authenticated;
