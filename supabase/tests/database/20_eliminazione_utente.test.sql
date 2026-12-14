-- US_FD_16: permessi, cascade dell'account e protezione della presidenza.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into public.girone (nome) values ('Eliminazione Test');
insert into public.lega (id, nome, girone_id)
select 'fd160000-0000-4000-8000-000000000001', 'LegaEliminazione', id
from public.girone where nome = 'Eliminazione Test';

insert into auth.users (id, email, raw_user_meta_data)
values
  ('fd160000-0000-4000-8000-000000000002', 'presidente.fd16@example.test', '{"nome_utente":"presidente.fd16"}'),
  ('fd160000-0000-4000-8000-000000000003', 'allenatore.fd16@example.test', '{"nome_utente":"allenatore.fd16"}');

insert into public.partecipazione (lega_id, utente_id, ruolo) values
  ('fd160000-0000-4000-8000-000000000001', 'fd160000-0000-4000-8000-000000000002', 'presidente'),
  ('fd160000-0000-4000-8000-000000000001', 'fd160000-0000-4000-8000-000000000003', 'fanta_allenatore');

insert into public.notifica (utente_id, messaggio)
values ('fd160000-0000-4000-8000-000000000003', 'Notifica di prova');

select ok(not has_table_privilege('authenticated', 'public.utente', 'DELETE'),
  'un utente autenticato non può eliminare profili direttamente');

select throws_ok(
  $$ delete from auth.users where id = 'fd160000-0000-4000-8000-000000000002' $$,
  'P2016', 'Impossibile eliminare un utente che è presidente di una lega.',
  'la cancellazione in Auth fallisce per un Presidente');
select is((select count(*) from auth.users where id = 'fd160000-0000-4000-8000-000000000002'),
  1::bigint, 'l’account del Presidente resta in Auth');
select is((select count(*) from public.partecipazione
  where utente_id = 'fd160000-0000-4000-8000-000000000002' and ruolo = 'presidente'),
  1::bigint, 'la lega conserva il suo Presidente');

select lives_ok(
  $$ delete from auth.users where id = 'fd160000-0000-4000-8000-000000000003' $$,
  'un account senza presidenze può essere eliminato da Auth');
select is((select count(*) from public.utente where id = 'fd160000-0000-4000-8000-000000000003'),
  0::bigint, 'il cascade elimina il profilo');
select is((select count(*) from public.partecipazione where utente_id = 'fd160000-0000-4000-8000-000000000003'),
  0::bigint, 'il cascade elimina la partecipazione');
select is((select count(*) from public.notifica where utente_id = 'fd160000-0000-4000-8000-000000000003'),
  0::bigint, 'il cascade elimina le notifiche');

select * from finish();
rollback;
