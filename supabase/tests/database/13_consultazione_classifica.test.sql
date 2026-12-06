-- Consultazione della classifica di lega (US_FD_07, FD-RF-07)
-- Si esegue con: npx supabase test db
-- Numeri dei casi TC_4.3: dopo la 12ª giornata luca 168,5, anna 161,
-- mario (Presidente) 154,5; la 13ª, calcolata e non pubblicata, vale 4, 15
-- e 8 punti; dopo la pubblicazione anna 176, luca 172,5, mario 162,5.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Consultazione');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from public.girone g
cross join (values ('Consultazione Solofra'), ('Consultazione Sarnese')) as s (nome)
where g.nome = 'Girone Consultazione';

insert into public.partita
  (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato,
   gol_casa, gol_ospite, statistiche_disponibili)
overriding system value
select 9501, 13, now() - interval '2 days', casa.id, ospite.id, 'conclusa', 2, 1, true
from public.squadra casa, public.squadra ospite
where casa.nome = 'Consultazione Solofra' and ospite.nome = 'Consultazione Sarnese';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a6111111-1111-1111-1111-111111111111'::uuid, 'mario.cons@test.it', 'mario_cons'),
  ('a6222222-2222-2222-2222-222222222222'::uuid, 'luca.cons@test.it', 'luca_cons'),
  ('a6333333-3333-3333-3333-333333333333'::uuid, 'anna.cons@test.it', 'anna_cons'),
  ('a6444444-4444-4444-4444-444444444444'::uuid, 'altro.cons@test.it', 'altro_cons'),
  ('a6555555-5555-5555-5555-555555555555'::uuid, 'estr.cons@test.it', 'estr_cons'),
  ('a6666666-6666-6666-6666-666666666666'::uuid, 'admin.cons@test.it', 'admin_cons')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Consultazione Solofra';

update public.utente set tipo_account = 'amministratore'
where id = 'a6666666-6666-6666-6666-666666666666';

-- 01: la lega dei casi TC_4.3, aggiornata alla 12ª
-- 02: un'altra lega; 03: una lega nuova, senza giornate pubblicate
insert into public.lega (id, nome, girone_id, data_aggiornamento_classifica)
select l.id, l.nome, g.id, l.aggiornamento
from (values
  ('a6aaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega Consultazione', '2026-11-30 18:00+01'::timestamptz),
  ('a6aaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega Altrui', null),
  ('a6aaaaaa-0000-0000-0000-000000000003'::uuid, 'Lega Nuova', null)
) as l (id, nome, aggiornamento)
join public.girone g on g.nome = 'Girone Consultazione';

insert into public.regolamento (lega_id) values
  ('a6aaaaaa-0000-0000-0000-000000000001'),
  ('a6aaaaaa-0000-0000-0000-000000000002'),
  ('a6aaaaaa-0000-0000-0000-000000000003');

insert into public.partecipazione (id, utente_id, lega_id, ruolo, nome_squadra, punteggio_totale) values
  ('a6bbbbbb-0000-0000-0000-000000000001', 'a6111111-1111-1111-1111-111111111111', 'a6aaaaaa-0000-0000-0000-000000000001', 'presidente', 'Lupi', 154.5),
  ('a6bbbbbb-0000-0000-0000-000000000002', 'a6222222-2222-2222-2222-222222222222', 'a6aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 168.5),
  ('a6bbbbbb-0000-0000-0000-000000000003', 'a6333333-3333-3333-3333-333333333333', 'a6aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 161),
  ('a6bbbbbb-0000-0000-0000-000000000004', 'a6444444-4444-4444-4444-444444444444', 'a6aaaaaa-0000-0000-0000-000000000002', 'presidente', null, 30),
  ('a6bbbbbb-0000-0000-0000-000000000005', 'a6222222-2222-2222-2222-222222222222', 'a6aaaaaa-0000-0000-0000-000000000003', 'presidente', null, 0),
  ('a6bbbbbb-0000-0000-0000-000000000006', 'a6333333-3333-3333-3333-333333333333', 'a6aaaaaa-0000-0000-0000-000000000003', 'fanta_allenatore', null, 0);

-- 11ª e 12ª pubblicate, 13ª calcolata e non ancora pubblicata
insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('a6cccccc-0000-0000-0000-000000000011', 'a6aaaaaa-0000-0000-0000-000000000001', 11, 'conclusa'),
  ('a6cccccc-0000-0000-0000-000000000012', 'a6aaaaaa-0000-0000-0000-000000000001', 12, 'conclusa'),
  ('a6cccccc-0000-0000-0000-000000000013', 'a6aaaaaa-0000-0000-0000-000000000001', 13, 'calcolata'),
  ('a6cccccc-0000-0000-0000-000000000099', 'a6aaaaaa-0000-0000-0000-000000000003', 1, 'aperta');

insert into public.selezione (giornata_id, partita_id) values
  ('a6cccccc-0000-0000-0000-000000000013', 9501);

insert into public.scheda_di_giornata
  (lega_id, giornata_id, partecipazione_id, partita_id, stato,
   gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio, punteggio)
select 'a6aaaaaa-0000-0000-0000-000000000001', 'a6cccccc-0000-0000-0000-000000000013',
       s.partecipazione::uuid, 9501, 'salvata', 2, 1, now() - interval '3 days', s.punti
from (values
  ('a6bbbbbb-0000-0000-0000-000000000002', 4.0),
  ('a6bbbbbb-0000-0000-0000-000000000003', 15.0),
  ('a6bbbbbb-0000-0000-0000-000000000001', 8.0)
) as s (partecipazione, punti);

-- ---------------------------------------------------------------
-- chi non partecipa NON legge la classifica
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'senza accesso NON si legge la classifica');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a6444444-4444-4444-4444-444444444444"}';

select throws_ok(
  $$select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', 'Solo i partecipanti della lega possono consultare la classifica',
  'il Presidente di un''altra lega NON legge la classifica');

set local request.jwt.claims = '{"sub": "a6555555-5555-5555-5555-555555555555"}';

select throws_ok(
  $$select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', 'Solo i partecipanti della lega possono consultare la classifica',
  'chi non partecipa a nessuna lega NON legge la classifica');

set local request.jwt.claims = '{"sub": "a6666666-6666-6666-6666-666666666666"}';

select throws_ok(
  $$select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', 'Solo i partecipanti della lega possono consultare la classifica',
  'un amministratore che non partecipa NON legge la classifica');

set local request.jwt.claims = '{"sub": "a6222222-2222-2222-2222-222222222222"}';

select throws_ok(
  $$select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000099')$$,
  '42501', 'Solo i partecipanti della lega possono consultare la classifica',
  'una lega che non esiste è rifiutata');

select throws_ok(
  $$select public.classifica_lega(null)$$,
  '42501', 'Solo i partecipanti della lega possono consultare la classifica',
  'senza lega non si legge niente');

-- ---------------------------------------------------------------
-- lega senza giornate pubblicate
-- ---------------------------------------------------------------
select is(
  public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000003') -> 'ultima_giornata',
  'null'::jsonb, 'senza giornate pubblicate l''ultima giornata è null');

select is(
  public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000003') -> 'data_aggiornamento',
  'null'::jsonb, 'e la classifica non è mai stata aggiornata');

select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') || ' ' || (r ->> 'punti_totali')
                    order by ordine)
   from jsonb_array_elements(public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000003') -> 'classifica')
        with ordinality as c (r, ordine)),
  array['1 anna_cons 0.0', '1 luca_cons 0.0'],
  'tutti a 0, primi a pari merito in ordine di nome');

-- ---------------------------------------------------------------
-- TC_4.3_1: il fanta-allenatore, punteggi della 12ª pubblicati
-- ---------------------------------------------------------------
create temp table prima on commit drop as
select public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') as c;

select is((select c ->> 'lega' from prima), 'Lega Consultazione', 'dice il nome della lega');

select is((select (c ->> 'ultima_giornata')::int from prima), 12,
  'TC_4.3_1: classifica aggiornata alla 12ª giornata');

select is((select (c ->> 'data_aggiornamento')::timestamptz from prima),
  '2026-11-30 18:00+01'::timestamptz, 'dice quando è stata aggiornata');

select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') || ' ' || (r ->> 'punti_totali')
                    order by ordine)
   from prima, jsonb_array_elements(c -> 'classifica') with ordinality as x (r, ordine)),
  array['1 luca_cons 168.5', '2 anna_cons 161.0', '3 mario_cons 154.5'],
  'TC_4.3_1: ordine per punti decrescenti');

select is((select c -> 'presidente' from prima), 'false'::jsonb,
  'TC_4.3_1: il fanta-allenatore non è Presidente, quindi niente modifica dei punti');

select is(
  (select array_agg(r ->> 'partecipante' order by r ->> 'partecipante')
   from prima, jsonb_array_elements(c -> 'classifica') r where (r ->> 'sono_io')::boolean),
  array['luca_cons'], '"sono io" vale solo per chi chiama');

select is(
  (select c -> 'classifica' -> 2 from prima),
  '{"posizione": 3, "utente_id": "a6111111-1111-1111-1111-111111111111", "partecipante": "mario_cons", "nome_squadra": "Lupi", "punti_totali": 154.5, "sono_io": false}'::jsonb,
  'ogni riga dice posizione, id utente, partecipante, squadra, punti e se sono io');

-- ---------------------------------------------------------------
-- TC_4.3_3: il Presidente vede la stessa classifica
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a6111111-1111-1111-1111-111111111111"}';

select is(public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') -> 'presidente', 'true'::jsonb,
  'TC_4.3_3: al Presidente la funzione dice che è Presidente');

select is(
  (select array_agg(r ->> 'partecipante' order by ordine)
   from jsonb_array_elements(public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') -> 'classifica')
        with ordinality as x (r, ordine)),
  array['luca_cons', 'anna_cons', 'mario_cons'],
  'TC_4.3_3: stessa classifica del fanta-allenatore');

-- ---------------------------------------------------------------
-- TC_4.3_2: prima e dopo la pubblicazione della 13ª
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a6222222-2222-2222-2222-222222222222"}';

select is(
  public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001'),
  (select c from prima),
  'TC_4.3_2: con la 13ª calcolata e non pubblicata la classifica resta quella della 12ª');

set local request.jwt.claims = '{"sub": "a6111111-1111-1111-1111-111111111111"}';
select lives_ok(
  $$select public.pubblica_giornata('a6cccccc-0000-0000-0000-000000000013')$$,
  'il Presidente pubblica la 13ª');

set local request.jwt.claims = '{"sub": "a6222222-2222-2222-2222-222222222222"}';

select is((public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') ->> 'ultima_giornata')::int, 13,
  'TC_4.3_2: dopo la pubblicazione la classifica è aggiornata alla 13ª');

select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') || ' ' || (r ->> 'punti_totali')
                    order by ordine)
   from jsonb_array_elements(public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') -> 'classifica')
        with ordinality as x (r, ordine)),
  array['1 anna_cons 176.0', '2 luca_cons 172.5', '3 mario_cons 162.5'],
  'TC_4.3_2: nuovo ordine dopo la pubblicazione');

select is((public.classifica_lega('a6aaaaaa-0000-0000-0000-000000000001') ->> 'data_aggiornamento')::timestamptz,
  now(), 'la data di aggiornamento è quella della pubblicazione');

select * from finish();
rollback;
