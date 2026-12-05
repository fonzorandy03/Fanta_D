-- Decisioni del Presidente (US_FD_21, TC_2.2_8 e TC_2.2_9).
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into public.girone (nome) values ('Richieste Test');
insert into public.squadra (nome, citta, girone_id)
select 'Squadra Richieste', 'Salerno', id from public.girone where nome = 'Richieste Test';
insert into public.lega (id, nome, girone_id)
select 'f0000000-0000-4000-8000-000000000001', 'Lega Richieste', id
from public.girone where nome = 'Richieste Test';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('f0000000-0000-4000-8000-000000000002'::uuid, 'presidente-richieste@example.test', 'presidente_richieste'),
  ('f0000000-0000-4000-8000-000000000003'::uuid, 'da-rifiutare@example.test', 'da_rifiutare'),
  ('f0000000-0000-4000-8000-000000000004'::uuid, 'da-accettare@example.test', 'da_accettare')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Squadra Richieste';

insert into public.partecipazione (lega_id, utente_id, ruolo) values
  ('f0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 'presidente');
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, stato) values
  ('f0000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000001',
   'f0000000-0000-4000-8000-000000000003', 'da-rifiutare@example.test', 'in_attesa_approvazione'),
  ('f0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000001',
   'f0000000-0000-4000-8000-000000000004', 'da-accettare@example.test', 'in_attesa_approvazione');

select ok(not has_function_privilege('anon', 'public.decidi_richiesta_lega(uuid,boolean)', 'execute'),
  'un anonimo non ha accesso alla decisione');
set local role authenticated;
set local request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000003"}';
select throws_ok($$ select * from public.elenca_richieste_lega('f0000000-0000-4000-8000-000000000001') $$,
  '42501', 'presidente_richiesto', 'un non Presidente non legge richieste');
select throws_ok($$ select public.decidi_richiesta_lega('f0000000-0000-4000-8000-000000000006', true) $$,
  '42501', 'presidente_richiesto', 'un non Presidente non decide per altri');

set local request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000002"}';
select is((select count(*) from public.elenca_richieste_lega('f0000000-0000-4000-8000-000000000001')),
  2::bigint, 'il Presidente vede entrambe le richieste in attesa');

select lives_ok($$ select public.decidi_richiesta_lega('f0000000-0000-4000-8000-000000000005', false) $$,
  'TC_2.2_8 il Presidente rifiuta');
select is((select stato from public.invito where id = 'f0000000-0000-4000-8000-000000000005'),
  'rifiutato', 'il rifiuto cambia lo stato');
select is((select count(*) from public.elenca_richieste_lega('f0000000-0000-4000-8000-000000000001')),
  1::bigint, 'la richiesta rifiutata sparisce dalla coda');
select is((select count(*) from public.partecipazione where lega_id = 'f0000000-0000-4000-8000-000000000001'),
  1::bigint, 'prima dell’approvazione i partecipanti restano invariati');

select lives_ok($$ select public.decidi_richiesta_lega('f0000000-0000-4000-8000-000000000006', true) $$,
  'TC_2.2_9 il Presidente approva');
select is((select stato from public.invito where id = 'f0000000-0000-4000-8000-000000000006'),
  'accettato', 'la richiesta approvata passa ad accettato');
select is((select ruolo from public.partecipazione where lega_id = 'f0000000-0000-4000-8000-000000000001'
    and utente_id = 'f0000000-0000-4000-8000-000000000004'),
  'fanta_allenatore', 'l’utente approvato entra nella lega');
select throws_ok($$ select public.decidi_richiesta_lega('f0000000-0000-4000-8000-000000000006', true) $$,
  'P2025', 'richiesta_non_disponibile', 'una seconda decisione non cambia i dati');
select is((select count(*) from public.elenca_richieste_lega('f0000000-0000-4000-8000-000000000001')),
  0::bigint, 'nessuna richiesta resta in coda');

set local request.jwt.claims = '{"sub":"f0000000-0000-4000-8000-000000000003"}';
select is((select count(*) from public.notifica where utente_id = 'f0000000-0000-4000-8000-000000000003'),
  1::bigint, 'l’utente rifiutato riceve una sola notifica');

reset role;
select * from finish();
rollback;
