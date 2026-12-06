-- US_FD_22: permessi e visibilità della lega dopo la rimozione.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into public.girone (nome) values ('Rimozione Test');
insert into public.squadra (nome, citta, girone_id)
select 'Squadra Rimozione', 'Avellino', id from public.girone where nome = 'Rimozione Test';
insert into public.lega (id, nome, girone_id)
select 'f2200000-0000-4000-8000-000000000001', 'Lega Rimozione', id
from public.girone where nome = 'Rimozione Test';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('f2200000-0000-4000-8000-000000000002'::uuid, 'mario.rimozione@example.test', 'mario.rimozione'),
  ('f2200000-0000-4000-8000-000000000003'::uuid, 'luca.rimozione@example.test', 'luca.rimozione'),
  ('f2200000-0000-4000-8000-000000000004'::uuid, 'anna.rimozione@example.test', 'anna.rimozione')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Squadra Rimozione';

insert into public.partecipazione (id, lega_id, utente_id, ruolo) values
  ('f2200000-0000-4000-8000-000000000005', 'f2200000-0000-4000-8000-000000000001',
   'f2200000-0000-4000-8000-000000000002', 'presidente'),
  ('f2200000-0000-4000-8000-000000000006', 'f2200000-0000-4000-8000-000000000001',
   'f2200000-0000-4000-8000-000000000003', 'fanta_allenatore'),
  ('f2200000-0000-4000-8000-000000000007', 'f2200000-0000-4000-8000-000000000001',
   'f2200000-0000-4000-8000-000000000004', 'fanta_allenatore');

select ok(not has_function_privilege('anon', 'public.elenca_partecipanti_lega(uuid)', 'execute'),
  'un anonimo non ha accesso all’elenco per la gestione');

set local role authenticated;
set local request.jwt.claims = '{"sub":"f2200000-0000-4000-8000-000000000003"}';
select is((select count(*) from public.lega where id = 'f2200000-0000-4000-8000-000000000001'),
  1::bigint, 'il partecipante vede la lega prima della rimozione');
select throws_ok($$ select * from public.elenca_partecipanti_lega('f2200000-0000-4000-8000-000000000001') $$,
  '42501', 'presidente_richiesto', 'il fanta-allenatore non accede all’elenco per la gestione');
with eliminate as (
  delete from public.partecipazione where id = 'f2200000-0000-4000-8000-000000000007' returning id
)
select is((select count(*) from eliminate), 0::bigint, 'il fanta-allenatore non rimuove un altro partecipante');

set local request.jwt.claims = '{"sub":"f2200000-0000-4000-8000-000000000002"}';
select is((select count(*) from public.elenca_partecipanti_lega('f2200000-0000-4000-8000-000000000001')),
  3::bigint, 'il Presidente vede tutte le partecipazioni');
with eliminate as (
  delete from public.partecipazione where id = 'f2200000-0000-4000-8000-000000000005' returning id
)
select is((select count(*) from eliminate), 0::bigint, 'TC_2.3_2 il Presidente non rimuove sé stesso');
with eliminate as (
  delete from public.partecipazione where id = 'f2200000-0000-4000-8000-000000000006' returning id
)
select is((select count(*) from eliminate), 1::bigint, 'TC_2.3_4 il Presidente rimuove il partecipante');
with eliminate as (
  delete from public.partecipazione where id = 'f2200000-0000-4000-8000-000000000006' returning id
)
select is((select count(*) from eliminate), 0::bigint, 'TC_2.3_1 una partecipazione già rimossa non è eliminabile');
select is((select count(*) from public.elenca_partecipanti_lega('f2200000-0000-4000-8000-000000000001')),
  2::bigint, 'restano il Presidente e l’altro fanta-allenatore');

set local request.jwt.claims = '{"sub":"f2200000-0000-4000-8000-000000000003"}';
select is((select count(*) from public.lega where id = 'f2200000-0000-4000-8000-000000000001'),
  0::bigint, 'TC_2.3_4 il partecipante rimosso non vede più la lega');

select * from finish();
rollback;
