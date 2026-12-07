-- US_FD_18: lunghezza, identità dell'autore e gestione dei soli stati.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('fd180000-0000-4000-8000-000000000001', 'autore.fd18@example.test', '{"nome_utente":"autore.fd18"}'),
  ('fd180000-0000-4000-8000-000000000002', 'altro.fd18@example.test', '{"nome_utente":"altro.fd18"}'),
  ('fd180000-0000-4000-8000-000000000003', 'admin.fd18@example.test', '{"nome_utente":"admin.fd18"}');
update public.utente set tipo_account = 'amministratore' where id = 'fd180000-0000-4000-8000-000000000003';

set local role anon;
select throws_ok($$
  insert into public.segnalazione (utente_id, descrizione)
  values ('fd180000-0000-4000-8000-000000000001', 'Prova ospite') $$,
  '42501', null, 'un ospite non invia segnalazioni');

set local role authenticated;
set local request.jwt.claims = '{"sub":"fd180000-0000-4000-8000-000000000001"}';

select throws_ok($$
  insert into public.segnalazione (utente_id, descrizione)
  values ('fd180000-0000-4000-8000-000000000001', E' \n\t ') $$,
  '23514', 'Inserisci una descrizione.', 'una descrizione di soli spazi non è valida');
select throws_ok($$
  insert into public.segnalazione (utente_id, descrizione)
  values ('fd180000-0000-4000-8000-000000000001', repeat('è', 301)) $$,
  '23514', 'La descrizione non può superare 300 caratteri.', 'la base dati rifiuta 301 caratteri');
select throws_ok($$
  insert into public.segnalazione (utente_id, descrizione)
  values ('fd180000-0000-4000-8000-000000000002', 'A nome di un altro utente') $$,
  '42501', null, 'l’autore non può impersonare un altro utente');
select lives_ok($$
  insert into public.segnalazione (id, utente_id, descrizione)
  values ('fd180000-0000-4000-8000-000000000004', 'fd180000-0000-4000-8000-000000000001', repeat('è', 300)) $$,
  'l’autore può inviare 300 caratteri');
select is((select stato from public.segnalazione where id = 'fd180000-0000-4000-8000-000000000004'),
  'aperta', 'la segnalazione nasce aperta');
with modificate as (
  update public.segnalazione set stato = 'risolta'
  where id = 'fd180000-0000-4000-8000-000000000004' returning id
)
select is((select count(*) from modificate), 0::bigint, 'l’autore non cambia lo stato');

set local request.jwt.claims = '{"sub":"fd180000-0000-4000-8000-000000000002"}';
select is((select count(*) from public.segnalazione where id = 'fd180000-0000-4000-8000-000000000004'),
  0::bigint, 'un altro utente non legge la segnalazione');

set local request.jwt.claims = '{"sub":"fd180000-0000-4000-8000-000000000003"}';
with modificate as (
  update public.segnalazione set stato = 'in_lavorazione'
  where id = 'fd180000-0000-4000-8000-000000000004' and stato = 'aperta' returning stato
)
select is((select stato from modificate), 'in_lavorazione', 'l’amministratore prende in esame');
with modificate as (
  update public.segnalazione set stato = 'risolta'
  where id = 'fd180000-0000-4000-8000-000000000004' and stato = 'in_lavorazione' returning stato
)
select is((select stato from modificate), 'risolta', 'l’amministratore segna il problema come risolto');
select throws_ok($$
  update public.segnalazione set descrizione = 'Modificata'
  where id = 'fd180000-0000-4000-8000-000000000004' $$,
  '42501', null, 'l’amministratore modifica solo lo stato');

select * from finish();
rollback;
