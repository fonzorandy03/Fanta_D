-- Modifica manuale dei punti (US_FD_27, FD-RF-27, UC-FD-08)
-- Si esegue con: npx supabase test db
-- Numeri dei casi TC_4.2: nella "Lega Modifica" luca ha 168,5 punti, anna 161
-- e mario (Presidente) 154,5.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Modifica');
insert into public.squadra (nome, citta, girone_id)
select 'Modifica Solofra', 'Città', g.id from public.girone g where g.nome = 'Girone Modifica';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a7111111-1111-1111-1111-111111111111'::uuid, 'mario.mod@test.it', 'mario_mod'),
  ('a7222222-2222-2222-2222-222222222222'::uuid, 'luca.mod@test.it', 'luca_mod'),
  ('a7333333-3333-3333-3333-333333333333'::uuid, 'anna.mod@test.it', 'anna_mod'),
  ('a7444444-4444-4444-4444-444444444444'::uuid, 'altro.mod@test.it', 'altro_mod'),
  ('a7555555-5555-5555-5555-555555555555'::uuid, 'estr.mod@test.it', 'estr_mod')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Modifica Solofra';

insert into public.lega (id, nome, girone_id, data_aggiornamento_classifica)
select l.id, l.nome, g.id, l.aggiornamento
from (values
  ('a7aaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega Modifica', '2026-11-30 18:00+01'::timestamptz),
  ('a7aaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega Altrui Mod', null)
) as l (id, nome, aggiornamento)
join public.girone g on g.nome = 'Girone Modifica';

insert into public.regolamento (lega_id) values
  ('a7aaaaaa-0000-0000-0000-000000000001'),
  ('a7aaaaaa-0000-0000-0000-000000000002');

insert into public.partecipazione (id, utente_id, lega_id, ruolo, nome_squadra, punteggio_totale) values
  ('a7bbbbbb-0000-0000-0000-000000000001', 'a7111111-1111-1111-1111-111111111111', 'a7aaaaaa-0000-0000-0000-000000000001', 'presidente', 'Lupi', 154.5),
  ('a7bbbbbb-0000-0000-0000-000000000002', 'a7222222-2222-2222-2222-222222222222', 'a7aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 168.5),
  ('a7bbbbbb-0000-0000-0000-000000000003', 'a7333333-3333-3333-3333-333333333333', 'a7aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 161),
  ('a7bbbbbb-0000-0000-0000-000000000004', 'a7444444-4444-4444-4444-444444444444', 'a7aaaaaa-0000-0000-0000-000000000002', 'presidente', null, 30);

-- punti e posizioni in classifica, come "1 luca_mod 168.5"
create function pg_temp.ordine() returns text[]
language sql as $$
  select array_agg(c.posizione || ' ' || c.nome_utente || ' ' || c.punteggio_totale
                   order by c.posizione, c.nome_utente)
  from public.classifica_di_lega c
  where c.lega_id = 'a7aaaaaa-0000-0000-0000-000000000001'
$$;
grant execute on function pg_temp.ordine() to public;

-- la classifica si vede solo da partecipante: si legge come mario
set local request.jwt.claims = '{"sub": "a7111111-1111-1111-1111-111111111111"}';
create temp table prima on commit drop as select pg_temp.ordine() as ordine;
grant select on prima to public;

-- ---------------------------------------------------------------
-- Il Presidente mario.rossi92 corregge i punti di luca_bianchi
-- ---------------------------------------------------------------
set local role authenticated;

select is((select ordine from prima),
  array['1 luca_mod 168.5', '2 anna_mod 161.0', '3 mario_mod 154.5'],
  'partenza: luca ha 168,5 punti');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', null)$$,
  'P0001', 'Inserisci un valore per i punti',
  'TC_4.2_1: campo vuoto');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 170.3)$$,
  'P0001', 'Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5',
  'TC_4.2_2: 170,3');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 170.25)$$,
  'P0001', 'Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5',
  'due decimali: 170,25');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 2500)$$,
  'P0001', 'Il punteggio deve essere compreso tra −100 e 2000',
  'TC_4.2_3: 2500');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', -100.5)$$,
  'P0001', 'Il punteggio deve essere compreso tra −100 e 2000',
  '-100,5 è fuori intervallo');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 2000.5)$$,
  'P0001', 'Il punteggio deve essere compreso tra −100 e 2000',
  '2000,5 è fuori intervallo');

select is(pg_temp.ordine(), (select ordine from prima),
  'dopo gli errori punti e classifica sono quelli di prima');

select is(
  (select data_aggiornamento_classifica from public.lega where id = 'a7aaaaaa-0000-0000-0000-000000000001'),
  '2026-11-30 18:00+01'::timestamptz,
  'dopo gli errori la data della classifica non cambia');

-- ---------------------------------------------------------------
-- TC_4.2_4: 170,5, salvato
-- ---------------------------------------------------------------
create temp table dopo on commit drop as
select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 170.5) as c;
grant select on dopo to public;

select is(
  (select punteggio_totale from public.partecipazione where id = 'a7bbbbbb-0000-0000-0000-000000000002'),
  170.5, 'TC_4.2_4: luca ha 170,5 punti');

select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') || ' ' || (r ->> 'punti_totali')
                    order by ordine)
   from dopo, jsonb_array_elements(c -> 'classifica') with ordinality as x (r, ordine)),
  array['1 luca_mod 170.5', '2 anna_mod 161.0', '3 mario_mod 154.5'],
  'TC_4.2_4: la risposta è la classifica aggiornata');

select is((select c from dopo), public.classifica_lega('a7aaaaaa-0000-0000-0000-000000000001'),
  'la risposta è identica a classifica_lega');

select is(
  (select r ->> 'utente_id'
   from dopo, jsonb_array_elements(c -> 'classifica') as x (r) where r ->> 'partecipante' = 'luca_mod'),
  'a7222222-2222-2222-2222-222222222222',
  'ogni riga porta l''id dell''utente');

select cmp_ok(
  (select data_aggiornamento_classifica from public.lega where id = 'a7aaaaaa-0000-0000-0000-000000000001'),
  '>', '2026-11-30 18:00+01'::timestamptz,
  'la data di aggiornamento della classifica avanza');

select is(
  (select punteggio_totale from public.partecipazione where id = 'a7bbbbbb-0000-0000-0000-000000000003'),
  161.0, 'gli altri partecipanti non cambiano');

-- la posizione cambia: anna supera luca
select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') order by ordine)
   from jsonb_array_elements(public.modifica_punti(
          'a7aaaaaa-0000-0000-0000-000000000001', 'a7333333-3333-3333-3333-333333333333', 175
        ) -> 'classifica') with ordinality as x (r, ordine)),
  array['1 anna_mod', '2 luca_mod', '3 mario_mod'],
  'con 175 punti anna passa prima e luca seconda');

-- a pari punti stessa posizione
select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') order by ordine)
   from jsonb_array_elements(public.modifica_punti(
          'a7aaaaaa-0000-0000-0000-000000000001', 'a7333333-3333-3333-3333-333333333333', 170.5
        ) -> 'classifica') with ordinality as x (r, ordine)),
  array['1 anna_mod', '1 luca_mod', '3 mario_mod'],
  'a pari punti stessa posizione');

-- il Presidente può correggere anche i propri punti
select lives_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7111111-1111-1111-1111-111111111111', 160)$$,
  'il Presidente corregge i propri punti');

-- limiti inclusi
select is(
  (select r ->> 'punti_totali'
   from jsonb_array_elements(public.modifica_punti(
          'a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', -100
        ) -> 'classifica') as x (r) where r ->> 'partecipante' = 'luca_mod'),
  '-100.0', '-100 è accettato');

select is(
  (select r ->> 'punti_totali'
   from jsonb_array_elements(public.modifica_punti(
          'a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 2000
        ) -> 'classifica') as x (r) where r ->> 'partecipante' = 'luca_mod'),
  '2000.0', '2000 è accettato');

-- l'utente deve partecipare alla lega
select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7555555-5555-5555-5555-555555555555', 10)$$,
  'P0001', 'L''utente non partecipa alla lega',
  'NON si modificano i punti di chi non partecipa alla lega');

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7444444-4444-4444-4444-444444444444', 10)$$,
  'P0001', 'L''utente non partecipa alla lega',
  'NON si modificano i punti di chi partecipa a un''altra lega');

-- ---------------------------------------------------------------
-- Chi non è il Presidente della lega
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a7333333-3333-3333-3333-333333333333"}';

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7333333-3333-3333-3333-333333333333', 999)$$,
  '42501', 'Solo il Presidente di Lega può modificare i punti',
  'il fanta-allenatore NON si dà i punti da solo');

set local request.jwt.claims = '{"sub": "a7444444-4444-4444-4444-444444444444"}';

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 10)$$,
  '42501', 'Solo il Presidente di Lega può modificare i punti',
  'il Presidente di un''altra lega NON modifica i punti');

set local request.jwt.claims = '{"sub": "a7555555-5555-5555-5555-555555555555"}';

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 10)$$,
  '42501', 'Solo il Presidente di Lega può modificare i punti',
  'chi non partecipa a nessuna lega NON modifica i punti');

set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 10)$$,
  '42501', 'Solo il Presidente di Lega può modificare i punti',
  'senza accesso NON si modificano i punti');

set local role anon;

select throws_ok(
  $$select public.modifica_punti('a7aaaaaa-0000-0000-0000-000000000001', 'a7222222-2222-2222-2222-222222222222', 10)$$,
  '42501', null,
  'l''utente anonimo NON può nemmeno chiamare la funzione');

-- ---------------------------------------------------------------
-- La modifica diretta dei punti non c'è più (resta il nome della squadra)
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a7111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$update public.partecipazione set punteggio_totale = 10 where id = 'a7bbbbbb-0000-0000-0000-000000000002'$$,
  '42501', null, 'il Presidente NON cambia i punti con un update diretto');

select lives_ok(
  $$update public.partecipazione set nome_squadra = 'Lupi FC' where id = 'a7bbbbbb-0000-0000-0000-000000000001'$$,
  'il nome della squadra resta modificabile');

reset role;
select * from finish();
rollback;
