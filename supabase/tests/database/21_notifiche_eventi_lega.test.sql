-- US_FD_39: notifiche generate dal server e isolate per destinatario.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into public.girone (nome) values ('Notifiche Test');
insert into public.lega (id, nome, girone_id)
select 'f3900000-0000-4000-8000-000000000001', 'Lega Notifiche', id
from public.girone where nome = 'Notifiche Test';

insert into auth.users (id, email, raw_user_meta_data) values
  ('f3900000-0000-4000-8000-000000000002', 'presidente-notifica@example.test', '{"nome_utente":"presidente_notifica"}'),
  ('f3900000-0000-4000-8000-000000000003', 'invitato-notifica@example.test', '{"nome_utente":"invitato_notifica"}'),
  ('f3900000-0000-4000-8000-000000000004', 'estraneo-notifica@example.test', '{"nome_utente":"estraneo_notifica"}');

insert into public.partecipazione (lega_id, utente_id, ruolo) values
  ('f3900000-0000-4000-8000-000000000001', 'f3900000-0000-4000-8000-000000000002', 'presidente');
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, stato) values
  ('f3900000-0000-4000-8000-000000000005', 'f3900000-0000-4000-8000-000000000001',
   'f3900000-0000-4000-8000-000000000003', 'invitato-notifica@example.test', 'in_attesa_approvazione');
insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('f3900000-0000-4000-8000-000000000006', 'f3900000-0000-4000-8000-000000000001', 3, 'calcolata');

select ok(not has_function_privilege('authenticated', 'public.crea_notifica(uuid, varchar)', 'execute'),
  'un utente non può chiamare direttamente la funzione di invio');
set local role authenticated;
set local request.jwt.claims = '{"sub":"f3900000-0000-4000-8000-000000000002"}';

select lives_ok($$ select public.decidi_richiesta_lega('f3900000-0000-4000-8000-000000000005', true) $$,
  'il Presidente approva la richiesta');
select throws_ok($$ select public.decidi_richiesta_lega('f3900000-0000-4000-8000-000000000005', true) $$,
  'P2025', 'richiesta_non_disponibile', 'una seconda approvazione non crea nuove notifiche');
select lives_ok($$ select public.pubblica_giornata('f3900000-0000-4000-8000-000000000006') $$,
  'il Presidente pubblica i punteggi');
select throws_ok($$ select public.pubblica_giornata('f3900000-0000-4000-8000-000000000006') $$,
  'P0001', 'La giornata è già stata pubblicata', 'la pubblicazione non si ripete');
select is((select count(*) from public.notifica), 1::bigint, 'il Presidente vede solo la propria notifica');

set local request.jwt.claims = '{"sub":"f3900000-0000-4000-8000-000000000003"}';
select is((select count(*) from public.notifica where messaggio like '%accettata.'), 1::bigint,
  'il destinatario riceve una sola notifica di approvazione');
select is((select count(*) from public.notifica where messaggio = 'Pubblicati i punteggi della giornata 3 per la lega Lega Notifiche.'), 1::bigint,
  'il destinatario riceve una sola notifica di pubblicazione');
select is((select count(*) from public.notifica where not letta), 2::bigint, 'il destinatario ha due notifiche non lette');
update public.notifica set letta = true where messaggio like '%accettata.';
select is((select count(*) from public.notifica where not letta), 1::bigint, 'la lettura aggiorna il conteggio');

set local request.jwt.claims = '{"sub":"f3900000-0000-4000-8000-000000000004"}';
select is((select count(*) from public.notifica), 0::bigint, 'l’estraneo non vede le notifiche della lega');
with modificate as (update public.notifica set letta = true returning id)
select is((select count(*) from modificate), 0::bigint, 'l’estraneo non marca notifiche altrui');
select throws_ok($$ insert into public.notifica (utente_id, messaggio)
  values ('f3900000-0000-4000-8000-000000000003', 'Finta notifica') $$,
  '42501', null, 'l’estraneo non può creare una notifica arbitraria');

reset role;
select * from finish();
rollback;
