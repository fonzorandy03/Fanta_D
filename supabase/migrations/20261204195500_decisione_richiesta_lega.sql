-- US_FD_21: il Presidente decide su una richiesta già accettata dall'invitato.
alter table public.invito drop constraint invito_stato_check;
alter table public.invito add constraint invito_stato_check
  check (stato in ('inviato', 'in_attesa_approvazione', 'accettato',
    'rifiutato', 'scaduto', 'annullato'));

drop index public.invito_uno_in_attesa;
create unique index invito_uno_in_attesa
  on public.invito (lega_id, destinatario_id)
  where stato in ('inviato', 'in_attesa_approvazione');

-- Una richiesta in attesa può essere decisa solo con la funzione transazionale.
alter policy "invito: il presidente annulla o rifiuta" on public.invito
  using (public.e_presidente(lega_id) and stato <> 'in_attesa_approvazione');

create function public.elenca_richieste_lega(p_lega_id uuid)
returns table (id uuid, nome_utente text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.e_presidente(p_lega_id) then
    raise exception using errcode = '42501', message = 'presidente_richiesto';
  end if;

  return query
    select i.id, u.nome_utente::text
    from public.invito i
    join public.utente u on u.id = i.destinatario_id
    where i.lega_id = p_lega_id and i.stato = 'in_attesa_approvazione'
    order by i.data_invio, i.id;
end;
$$;

create function public.decidi_richiesta_lega(p_invito_id uuid, p_accetta boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  richiesta public.invito%rowtype;
begin
  select i.* into richiesta
    from public.invito i
    join public.partecipazione presidente
      on presidente.lega_id = i.lega_id
      and presidente.utente_id = (select auth.uid())
      and presidente.ruolo = 'presidente'
    where i.id = p_invito_id
    for update of i for share of presidente;

  if not found then
    raise exception using errcode = '42501', message = 'presidente_richiesto';
  end if;

  if p_accetta is null or richiesta.stato <> 'in_attesa_approvazione' then
    raise exception using errcode = 'P2025', message = 'richiesta_non_disponibile';
  end if;

  if p_accetta then
    insert into public.partecipazione (lega_id, utente_id, ruolo)
      values (richiesta.lega_id, richiesta.destinatario_id, 'fanta_allenatore')
      on conflict (utente_id, lega_id) do nothing;
  end if;

  update public.invito
    set stato = case when p_accetta then 'accettato' else 'rifiutato' end
    where id = richiesta.id;

  if not p_accetta then
    insert into public.notifica (utente_id, messaggio)
      values (richiesta.destinatario_id, 'La richiesta di partecipazione alla lega è stata rifiutata.');
  end if;
end;
$$;

revoke all on function public.elenca_richieste_lega(uuid) from public, anon;
revoke all on function public.decidi_richiesta_lega(uuid, boolean) from public, anon;
grant execute on function public.elenca_richieste_lega(uuid) to authenticated;
grant execute on function public.decidi_richiesta_lega(uuid, boolean) to authenticated;
