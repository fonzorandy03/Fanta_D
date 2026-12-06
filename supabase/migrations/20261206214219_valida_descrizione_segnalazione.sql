-- Convalida le nuove descrizioni senza impedire la gestione delle segnalazioni storiche.
create function public.valida_descrizione_segnalazione()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.descrizione !~ '[^[:space:]]' then
    raise exception 'Inserisci una descrizione.' using errcode = '23514';
  end if;
  if char_length(new.descrizione) > 300 then
    raise exception 'La descrizione non può superare 300 caratteri.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.valida_descrizione_segnalazione() from public, anon, authenticated;

create trigger valida_descrizione_segnalazione
before insert or update of descrizione on public.segnalazione
for each row execute function public.valida_descrizione_segnalazione();

-- La policy di aggiornamento riserva l'operazione agli amministratori.
revoke update on public.segnalazione from authenticated;
grant update (stato) on public.segnalazione to authenticated;
