-- Protegge anche il cascade da auth.users, nella stessa transazione dell'eliminazione.
create function public.proteggi_presidente_eliminazione_utente()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Attende anche eventuali modifiche concorrenti al ruolo già registrato.
  perform 1 from public.partecipazione where utente_id = old.id for update;

  if exists (
    select 1
    from public.partecipazione
    where utente_id = old.id and ruolo = 'presidente'
  ) then
    raise exception 'Impossibile eliminare un utente che è presidente di una lega.'
      using errcode = 'P2016';
  end if;
  return old;
end;
$$;

revoke execute on function public.proteggi_presidente_eliminazione_utente() from public, anon, authenticated;

create trigger proteggi_presidente_eliminazione_utente
before delete on public.utente
for each row execute function public.proteggi_presidente_eliminazione_utente();
