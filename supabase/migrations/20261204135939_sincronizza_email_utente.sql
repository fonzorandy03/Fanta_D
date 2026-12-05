-- US_FD_05: da applicare dopo la migrazione che crea public.utente.
-- Aggiorna il profilo quando Supabase Auth conferma il nuovo indirizzo.
create schema if not exists privato;

create function privato.sincronizza_email_utente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.utente
  set email = new.email
  where id = new.id
    and email is distinct from new.email;

  return new;
end;
$$;

revoke all on function privato.sincronizza_email_utente() from public, anon, authenticated;

create trigger alla_conferma_email_sincronizza_profilo
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function privato.sincronizza_email_utente();
