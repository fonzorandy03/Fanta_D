-- Una prenotazione identifica il messaggio durante i retry. L'invito visibile
-- in public.invito viene registrato dopo la risposta positiva del servizio email.
create schema if not exists privato;

create table privato.invio_invito (
  id uuid primary key default gen_random_uuid(),
  lega_id uuid not null references public.lega(id) on delete cascade,
  destinatario_id uuid not null references public.utente(id) on delete cascade,
  email_destinatario varchar(100) not null,
  creato_il timestamptz not null default now(),
  unique (lega_id, destinatario_id)
);

revoke all on privato.invio_invito from public, anon, authenticated;
grant usage on schema privato to service_role;
grant select, insert, update, delete on privato.invio_invito to service_role;

create function public.prepara_invio_invito(p_mittente uuid, p_lega uuid, p_email text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  destinatario public.utente%rowtype;
  prenotazione privato.invio_invito%rowtype;
begin
  if not exists (
    select 1 from public.partecipazione
    where lega_id = p_lega and utente_id = p_mittente and ruolo = 'presidente'
  ) then
    raise exception using errcode = 'P2021', message = 'presidente_richiesto';
  end if;

  select * into destinatario from public.utente where lower(email) = lower(trim(p_email));
  if not found then
    raise exception using errcode = 'P2022', message = 'destinatario_assente';
  end if;

  if exists (
    select 1 from public.partecipazione
    where lega_id = p_lega and utente_id = destinatario.id
  ) or exists (
    select 1 from public.invito
    where lega_id = p_lega and destinatario_id = destinatario.id
      and stato in ('inviato', 'in_attesa_approvazione')
  ) then
    raise exception using errcode = 'P2023', message = 'invito_duplicato';
  end if;

  insert into privato.invio_invito (lega_id, destinatario_id, email_destinatario)
  values (p_lega, destinatario.id, destinatario.email)
  on conflict (lega_id, destinatario_id) do update
    set destinatario_id = excluded.destinatario_id
  returning * into prenotazione;

  -- Resend conserva la chiave per 24 ore. Fuori da questa finestra
  -- una risposta ambigua richiede verifica prima di inviare di nuovo.
  if prenotazione.creato_il < now() - interval '23 hours'
    or prenotazione.email_destinatario <> destinatario.email then
    raise exception using errcode = 'P2024', message = 'invio_da_verificare';
  end if;

  return jsonb_build_object('id', prenotazione.id, 'email', prenotazione.email_destinatario);
end;
$$;

create function public.conferma_invio_invito(p_mittente uuid, p_invito uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  prenotazione privato.invio_invito%rowtype;
begin
  select * into prenotazione from privato.invio_invito where id = p_invito for update;
  if not found then
    if exists (
      select 1 from public.invito i join public.partecipazione p on p.lega_id = i.lega_id
      where i.id = p_invito and p.utente_id = p_mittente and p.ruolo = 'presidente'
    ) then
      return p_invito;
    end if;
    raise exception using errcode = 'P2024', message = 'invio_da_verificare';
  end if;

  if not exists (
    select 1 from public.partecipazione
    where lega_id = prenotazione.lega_id and utente_id = p_mittente and ruolo = 'presidente'
  ) then
    raise exception using errcode = 'P2021', message = 'presidente_richiesto';
  end if;
  if exists (
    select 1 from public.partecipazione
    where lega_id = prenotazione.lega_id and utente_id = prenotazione.destinatario_id
  ) then
    raise exception using errcode = 'P2023', message = 'invito_duplicato';
  end if;

  insert into public.invito (id, lega_id, destinatario_id, email_destinatario)
  values (prenotazione.id, prenotazione.lega_id, prenotazione.destinatario_id, prenotazione.email_destinatario);

  insert into public.notifica (utente_id, messaggio)
  values (prenotazione.destinatario_id, 'Hai ricevuto un invito a una lega.');

  delete from privato.invio_invito where id = prenotazione.id;
  return prenotazione.id;
end;
$$;

revoke all on function public.prepara_invio_invito(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.conferma_invio_invito(uuid, uuid) from public, anon, authenticated;
grant execute on function public.prepara_invio_invito(uuid, uuid, text) to service_role;
grant execute on function public.conferma_invio_invito(uuid, uuid) to service_role;
