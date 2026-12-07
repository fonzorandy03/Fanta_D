-- US_FD_36: apertura del dialogo, invio, ripetizioni e isolamento degli utenti.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('fd360000-0000-4000-8000-000000000001', 'alice.fd36@example.test', '{"nome_utente":"alice.fd36"}'),
  ('fd360000-0000-4000-8000-000000000002', 'bruno.fd36@example.test', '{"nome_utente":"bruno.fd36"}'),
  ('fd360000-0000-4000-8000-000000000003', 'carla.fd36@example.test', '{"nome_utente":"carla.fd36"}');

select ok(not has_table_privilege('anon', 'public.messaggio', 'SELECT'), 'un ospite non legge i messaggi');
select ok(not has_function_privilege('anon', 'public.apri_conversazione(text)', 'EXECUTE'),
  'un ospite non può aprire dialoghi');

set local role authenticated;
set local request.jwt.claims = '{"sub":"fd360000-0000-4000-8000-000000000001"}';

select throws_ok($$ select public.apri_conversazione('ALICE.FD36') $$,
  '22023', 'chat_destinatario_proprio', 'non si apre un dialogo con sé stessi');
select throws_ok($$ select public.apri_conversazione('assente.fd36') $$,
  'P0002', 'chat_utente_non_trovato', 'il destinatario deve esistere');

select set_config('test.chat_fd36', public.apri_conversazione(' BRUNO.FD36 ')::text, true);
select is((select count(*) from public.conversazione), 1::bigint, 'il primo partecipante vede il dialogo');
select is((select nome_utente from public.elenca_conversazioni()), 'bruno.fd36', 'il nome esposto è quello dell’interlocutore');

select throws_ok($$
  insert into public.messaggio (conversazione_id, autore_id, testo, chiave_invio)
  values (current_setting('test.chat_fd36')::uuid, 'fd360000-0000-4000-8000-000000000002', 'Falso autore', 'test-chiave-000')
$$, '42501', null, 'non si inserisce direttamente un messaggio con autore arbitrario');

select is((select autore_id from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, '  Ciao Bruno  ', 'test-chiave-001')),
  'fd360000-0000-4000-8000-000000000001'::uuid, 'l’autore è determinato dalla sessione');
select is((select testo from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, 'Ciao Bruno', 'test-chiave-001')),
  'Ciao Bruno', 'un nuovo tentativo restituisce lo stesso messaggio pulito');
select is((select count(*) from public.messaggio), 1::bigint, 'il tentativo non duplica il messaggio');
select throws_ok($$
  select * from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, E' \n\t ', 'test-chiave-002')
$$, '23514', null, 'il database rifiuta il testo vuoto');
select throws_ok($$
  select * from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, repeat('a',1001), 'test-chiave-003')
$$, '23514', null, 'il database rifiuta più di mille caratteri');

set local request.jwt.claims = '{"sub":"fd360000-0000-4000-8000-000000000002"}';
select is(public.apri_conversazione('alice.fd36'), current_setting('test.chat_fd36')::uuid,
  'la stessa coppia riusa il dialogo anche in ordine inverso');
select is((select count(*) from public.messaggio), 1::bigint, 'l’altro partecipante legge il messaggio');
select is((select testo from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, 'Ciao Alice', 'test-chiave-001')),
  'Ciao Alice', 'la chiave di invio è separata per autore');

set local request.jwt.claims = '{"sub":"fd360000-0000-4000-8000-000000000003"}';
select is((select count(*) from public.elenca_conversazioni(current_setting('test.chat_fd36')::uuid)),
  0::bigint, 'un estraneo non vede i dati del dialogo');
select is((select count(*) from public.messaggio), 0::bigint, 'un estraneo non legge i messaggi');
select throws_ok($$
  select * from public.invia_messaggio(current_setting('test.chat_fd36')::uuid, 'Intrusione', 'test-chiave-004')
$$, '42501', 'chat_accesso_negato', 'un estraneo non può inviare al dialogo');

select * from finish();
rollback;
