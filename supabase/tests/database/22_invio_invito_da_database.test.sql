-- invia_invito_email: permessi, errori di validazione e invio non riuscito.
-- La spedizione riuscita (Mailpit o Resend) richiede un servizio email raggiungibile
-- e si prova a mano; qui l'indirizzo di Mailpit punta a una porta chiusa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into public.girone (nome) values ('Invio DB Test');
insert into public.squadra (nome, citta, girone_id)
select 'Squadra Invio DB Test', 'Salerno', id from public.girone where nome = 'Invio DB Test';
insert into public.lega (id, nome, girone_id)
select 'db000000-0000-4000-8000-000000000001', 'Lega Invio DB Test', id
from public.girone where nome = 'Invio DB Test';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('db000000-0000-4000-8000-000000000002'::uuid, 'presidente-db@example.test', 'presidente_db'),
  ('db000000-0000-4000-8000-000000000003'::uuid, 'destinatario-db@example.test', 'destinatario_db'),
  ('db000000-0000-4000-8000-000000000004'::uuid, 'membro-db@example.test', 'membro_db'),
  ('db000000-0000-4000-8000-000000000005'::uuid, 'secondo-db@example.test', 'secondo_db')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Squadra Invio DB Test';

insert into public.partecipazione (lega_id, utente_id, ruolo) values
  ('db000000-0000-4000-8000-000000000001', 'db000000-0000-4000-8000-000000000002', 'presidente'),
  ('db000000-0000-4000-8000-000000000001', 'db000000-0000-4000-8000-000000000004', 'fanta_allenatore');

-- Mailpit su una porta chiusa: il servizio email non risponde
-- (la transazione è annullata alla fine, quindi la configurazione locale non cambia)
delete from privato.configurazione_inviti;
insert into privato.configurazione_inviti (chiave, valore) values
  ('modalita', 'mailpit'),
  ('mailpit_url', 'http://127.0.0.1:9'),
  ('mittente', 'FantaD <inviti@fantad.local>');

select is(has_function_privilege('anon', 'public.invia_invito_email(uuid,text)', 'execute'),
  false, 'chi non ha fatto l’accesso non può invitare');
select is(has_function_privilege('authenticated', 'public.invia_invito_email(uuid,text)', 'execute'),
  true, 'l’utente autenticato può invitare');
select is(has_table_privilege('authenticated', 'privato.configurazione_inviti', 'select'),
  false, 'la configurazione degli invii non si legge dal client');

set local role anon;
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'destinatario-db@example.test')$$, '42501', null, 'senza accesso la chiamata è negata');

set local role authenticated;
set local request.jwt.claims = '{"sub": "db000000-0000-4000-8000-000000000004"}';
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'destinatario-db@example.test')$$, 'P2021', null, 'un membro non può invitare');

set local request.jwt.claims = '{"sub": "db000000-0000-4000-8000-000000000002"}';
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001', 'boh')$$,
  'P2020', null, 'email in formato errato');
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001', '')$$,
  'P2020', null, 'email vuota');
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  repeat('a', 96) || '@b.it')$$, 'P2020', null, 'email oltre 100 caratteri');
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'sconosciuto@example.test')$$, 'P2022', null, 'il destinatario deve essere registrato');
select throws_ok($$select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'membro-db@example.test')$$, 'P2023', null, 'un membro non può essere invitato di nuovo');

create temp table esito_invio as
select public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'destinatario-db@example.test') as esito;
grant select on esito_invio to authenticated;

select is((select esito ->> 'codice' from esito_invio), 'invio_fallito',
  'se il servizio email non risponde l’esito è invio_fallito');

reset role;
select is((select count(*) from public.invito where lega_id = 'db000000-0000-4000-8000-000000000001'),
  0::bigint, 'senza spedizione non esiste un invito');
create temp table prenotazione_invio as
select id from privato.invio_invito where lega_id = 'db000000-0000-4000-8000-000000000001';
select is((select count(*) from prenotazione_invio), 1::bigint,
  'la prenotazione resta, così un nuovo tentativo usa la stessa chiave');

-- senza configurazione non si prenota nulla
delete from privato.configurazione_inviti;
set local role authenticated;
set local request.jwt.claims = '{"sub": "db000000-0000-4000-8000-000000000002"}';
select is((public.invia_invito_email('db000000-0000-4000-8000-000000000001',
  'secondo-db@example.test')) ->> 'codice', 'invio_fallito',
  'senza configurazione l’esito è invio_fallito');
reset role;
select is((select count(*) from privato.invio_invito where lega_id = 'db000000-0000-4000-8000-000000000001'),
  1::bigint, 'senza configurazione non si crea nessuna nuova prenotazione');

select * from finish();
rollback;
