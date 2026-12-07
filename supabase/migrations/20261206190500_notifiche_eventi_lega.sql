-- US_FD_39. Le notifiche nascono dalle transazioni che autorizzano l'evento.
create function public.notifica_richiesta_accettata()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  perform public.crea_notifica(new.destinatario_id, 'La richiesta di partecipazione alla lega è stata accettata.');
  return new;
end;
$$;

revoke execute on function public.notifica_richiesta_accettata() from public, anon, authenticated;

create trigger dopo_accettazione_richiesta_invia_notifica
after update of stato on public.invito
for each row
when (old.stato = 'in_attesa_approvazione' and new.stato = 'accettato')
execute function public.notifica_richiesta_accettata();

create function public.notifica_punteggi_pubblicati()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.notifica (utente_id, messaggio)
    select p.utente_id,
           format('Pubblicati i punteggi della giornata %s per la lega %s.', new.numero, l.nome)
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    where p.lega_id = new.lega_id;
  return new;
end;
$$;

revoke execute on function public.notifica_punteggi_pubblicati() from public, anon, authenticated;

create trigger dopo_pubblicazione_punteggi_invia_notifica
after update of stato on public.giornata_di_lega
for each row
when (old.stato = 'calcolata' and new.stato = 'conclusa')
execute function public.notifica_punteggi_pubblicati();
