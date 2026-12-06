-- Il Presidente vede i nomi dei partecipanti senza ampliare la lettura di utente.
create function public.elenca_partecipanti_lega(p_lega_id uuid)
returns table (id uuid, utente_id uuid, nome_utente text, ruolo text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.e_presidente(p_lega_id) then
    raise exception using errcode = '42501', message = 'presidente_richiesto';
  end if;

  return query
    select p.id, p.utente_id, u.nome_utente::text, p.ruolo
    from public.partecipazione p
    join public.utente u on u.id = p.utente_id
    where p.lega_id = p_lega_id
    order by p.data_adesione, p.id;
end;
$$;

revoke all on function public.elenca_partecipanti_lega(uuid) from public, anon;
grant execute on function public.elenca_partecipanti_lega(uuid) to authenticated;
