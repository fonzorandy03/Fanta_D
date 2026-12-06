-- Pubblicazione dei punteggi e classifica di lega (US_FD_10, UC-FD-07 passi 7-8)
-- Si esegue con: npx supabase test db
-- Numeri del TC_4.3_2: dopo la 12ª giornata luca 168,5, anna 161, mario 154,5;
-- la 13ª vale 4, 15 e 8 punti; dopo la pubblicazione anna 176, luca 172,5,
-- mario 162,5.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Classifica');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from public.girone g
cross join (values ('Classifica Solofra'), ('Classifica Sarnese'), ('Classifica Cavese'), ('Classifica Nocerina'))
  as s (nome)
where g.nome = 'Girone Classifica';

insert into public.partita
  (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato,
   gol_casa, gol_ospite, statistiche_disponibili)
overriding system value
select m.id, 13, now() - interval '2 days', casa.id, ospite.id, 'conclusa', 2, 1, true
from (values
  (9401, 'Classifica Solofra', 'Classifica Sarnese'),
  (9402, 'Classifica Cavese', 'Classifica Nocerina')
) as m (id, casa, ospite)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a5111111-1111-1111-1111-111111111111'::uuid, 'mario.clas@test.it', 'mario_clas'),
  ('a5222222-2222-2222-2222-222222222222'::uuid, 'luca.clas@test.it', 'luca_clas'),
  ('a5333333-3333-3333-3333-333333333333'::uuid, 'anna.clas@test.it', 'anna_clas'),
  ('a5444444-4444-4444-4444-444444444444'::uuid, 'beppe.clas@test.it', 'beppe_clas'),
  ('a5555555-5555-5555-5555-555555555555'::uuid, 'nuovo.clas@test.it', 'nuovo_clas'),
  ('a5666666-6666-6666-6666-666666666666'::uuid, 'altro.clas@test.it', 'altro_clas'),
  ('a5777777-7777-7777-7777-777777777777'::uuid, 'estr.clas@test.it', 'estr_clas')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Classifica Solofra';

insert into public.lega (id, nome, girone_id, data_aggiornamento_classifica)
select l.id, l.nome, g.id, '2026-11-30 18:00+01'
from (values
  ('a5aaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega Classifica'),
  ('a5aaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega Altrui')
) as l (id, nome)
join public.girone g on g.nome = 'Girone Classifica';

insert into public.regolamento (lega_id) values
  ('a5aaaaaa-0000-0000-0000-000000000001'),
  ('a5aaaaaa-0000-0000-0000-000000000002');

-- totali dopo la 12ª giornata; nuovo è entrato dopo la generazione delle
-- schede della 13ª e non ne ha
insert into public.partecipazione (id, utente_id, lega_id, ruolo, nome_squadra, punteggio_totale) values
  ('a5bbbbbb-0000-0000-0000-000000000001', 'a5111111-1111-1111-1111-111111111111', 'a5aaaaaa-0000-0000-0000-000000000001', 'presidente', 'Lupi', 154.5),
  ('a5bbbbbb-0000-0000-0000-000000000002', 'a5222222-2222-2222-2222-222222222222', 'a5aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', 'Falchi', 168.5),
  ('a5bbbbbb-0000-0000-0000-000000000003', 'a5333333-3333-3333-3333-333333333333', 'a5aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', 'Volpi', 161),
  ('a5bbbbbb-0000-0000-0000-000000000004', 'a5444444-4444-4444-4444-444444444444', 'a5aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 50),
  ('a5bbbbbb-0000-0000-0000-000000000005', 'a5555555-5555-5555-5555-555555555555', 'a5aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore', null, 0),
  ('a5bbbbbb-0000-0000-0000-000000000006', 'a5666666-6666-6666-6666-666666666666', 'a5aaaaaa-0000-0000-0000-000000000002', 'presidente', null, 0);

insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('a5cccccc-0000-0000-0000-000000000012', 'a5aaaaaa-0000-0000-0000-000000000001', 12, 'conclusa'),
  ('a5cccccc-0000-0000-0000-000000000013', 'a5aaaaaa-0000-0000-0000-000000000001', 13, 'calcolata'),
  ('a5cccccc-0000-0000-0000-000000000014', 'a5aaaaaa-0000-0000-0000-000000000001', 14, 'aperta');

insert into public.selezione (giornata_id, partita_id) values
  ('a5cccccc-0000-0000-0000-000000000013', 9401),
  ('a5cccccc-0000-0000-0000-000000000013', 9402);

-- schede della 13ª già calcolate: luca 4 + 0, anna 7,5 + 7,5, mario 5,5 + 2,5,
-- beppe 2,5 + 0
insert into public.scheda_di_giornata
  (lega_id, giornata_id, partecipazione_id, partita_id, stato,
   gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio, punteggio)
select 'a5aaaaaa-0000-0000-0000-000000000001', 'a5cccccc-0000-0000-0000-000000000013',
       s.partecipazione::uuid, s.partita, s.stato, s.gc, s.go,
       case when s.stato = 'salvata' then now() - interval '3 days' end, s.punti
from (values
  ('a5bbbbbb-0000-0000-0000-000000000002', 9401, 'salvata', 1, 1, 4.0),
  ('a5bbbbbb-0000-0000-0000-000000000002', 9402, 'da_compilare', null::int, null::int, 0.0),
  ('a5bbbbbb-0000-0000-0000-000000000003', 9401, 'salvata', 2, 1, 7.5),
  ('a5bbbbbb-0000-0000-0000-000000000003', 9402, 'salvata', 2, 1, 7.5),
  ('a5bbbbbb-0000-0000-0000-000000000001', 9401, 'salvata', 2, 1, 5.5),
  ('a5bbbbbb-0000-0000-0000-000000000001', 9402, 'salvata', 0, 0, 2.5),
  ('a5bbbbbb-0000-0000-0000-000000000004', 9401, 'salvata', 0, 0, 2.5),
  ('a5bbbbbb-0000-0000-0000-000000000004', 9402, 'da_compilare', null::int, null::int, 0.0)
) as s (partecipazione, partita, stato, gc, go, punti);

-- ---------------------------------------------------------------
-- utente non autenticato
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  '42501', null, 'senza accesso NON si pubblica');

-- ---------------------------------------------------------------
-- fanta-allenatore, presidente di un'altra lega, estraneo
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a5222222-2222-2222-2222-222222222222"}';

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  '42501', 'Solo il Presidente di Lega può pubblicare la giornata',
  'il fanta-allenatore NON pubblica');

set local request.jwt.claims = '{"sub": "a5666666-6666-6666-6666-666666666666"}';

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  '42501', 'Solo il Presidente di Lega può pubblicare la giornata',
  'il Presidente di un''altra lega NON pubblica');

set local request.jwt.claims = '{"sub": "a5777777-7777-7777-7777-777777777777"}';

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  '42501', 'Solo il Presidente di Lega può pubblicare la giornata',
  'chi non partecipa NON pubblica');

-- ---------------------------------------------------------------
-- Presidente: giornate che non si pubblicano
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a5111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.pubblica_giornata(null)$$,
  '42501', 'Solo il Presidente di Lega può pubblicare la giornata',
  'senza giornata non si pubblica');

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000099')$$,
  '42501', 'Solo il Presidente di Lega può pubblicare la giornata',
  'una giornata che non esiste è rifiutata');

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000014')$$,
  'P0001', 'Calcola la giornata prima di pubblicarla',
  'una giornata non calcolata non si pubblica');

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000012')$$,
  'P0001', 'La giornata è già stata pubblicata',
  'una giornata già pubblicata non si pubblica di nuovo');

-- ---------------------------------------------------------------
-- prima della pubblicazione (TC_4.3_2, passo 1)
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a5222222-2222-2222-2222-222222222222"}';

select is(
  (select array_agg(nome_utente::text || ' ' || punteggio_totale order by posizione, nome_utente)
   from public.classifica_di_lega where lega_id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  array['luca_clas 168.5', 'anna_clas 161.0', 'mario_clas 154.5', 'beppe_clas 50.0', 'nuovo_clas 0.0'],
  'prima della pubblicazione la classifica resta alla 12ª giornata');

select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a5cccccc-0000-0000-0000-000000000013'),
  0::bigint, 'prima della pubblicazione il fanta-allenatore NON vede le schede calcolate');

-- una correzione manuale di beppe da 50 a 52 (UC-FD-08, test 18): qui il
-- dato si prepara come proprietario, senza toccare la data della classifica
reset role;
set local request.jwt.claims = '{}';
update public.partecipazione set punteggio_totale = 52
where id = 'a5bbbbbb-0000-0000-0000-000000000004';

-- ---------------------------------------------------------------
-- pubblicazione non riuscita: tutto o niente (8.a)
-- mario a 1995 + 8 supererebbe il massimo di 2000
-- ---------------------------------------------------------------
reset role;
set local request.jwt.claims = '{}';
update public.partecipazione set punteggio_totale = 1995
where id = 'a5bbbbbb-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "a5111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  '23514', null, 'se un totale non è valido la pubblicazione fallisce');

select is(
  (select array_agg(punteggio_totale order by id) from public.partecipazione
   where lega_id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  array[1995, 168.5, 161, 52, 0]::numeric[],
  'la pubblicazione fallita NON cambia nessun totale');

select is(
  (select stato from public.giornata_di_lega where id = 'a5cccccc-0000-0000-0000-000000000013'),
  'calcolata', 'la giornata resta da pubblicare');

select is(
  (select data_aggiornamento_classifica from public.lega where id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  '2026-11-30 18:00+01'::timestamptz, 'la data della classifica non cambia');

reset role;
set local request.jwt.claims = '{}';
update public.partecipazione set punteggio_totale = 154.5
where id = 'a5bbbbbb-0000-0000-0000-000000000001';

-- ---------------------------------------------------------------
-- pubblicazione (TC_4.1_5 e TC_4.3_2, passo 2)
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a5111111-1111-1111-1111-111111111111"}';

create temp table pubblicazione on commit drop as
select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013') as p;

select is(
  (select array_agg(punteggio_totale order by id) from public.partecipazione
   where lega_id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  array[162.5, 172.5, 176, 54.5, 0]::numeric[],
  'ai totali si aggiungono i punti della giornata: 154,5 + 8, 168,5 + 4, 161 + 15');

select is(
  (select punteggio_totale from public.partecipazione where id = 'a5bbbbbb-0000-0000-0000-000000000004'),
  54.5::numeric, 'la correzione manuale resta: 52 + 2,5');

select is(
  (select punteggio_totale from public.partecipazione where id = 'a5bbbbbb-0000-0000-0000-000000000005'),
  0::numeric, 'chi non ha schede nella giornata non cambia');

select is(
  (select stato from public.giornata_di_lega where id = 'a5cccccc-0000-0000-0000-000000000013'),
  'conclusa', 'la giornata passa a conclusa');

select is(
  (select data_aggiornamento_classifica from public.lega where id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  now(), 'la data della classifica è aggiornata');

select is(
  (select (p ->> 'data_aggiornamento')::timestamptz from pubblicazione),
  now(), 'e la restituisce');

select is(
  (select (p ->> 'numero')::int from pubblicazione), 13, 'dice quale giornata è stata pubblicata');

select is(
  (select array_agg((r ->> 'posizione') || ' ' || (r ->> 'partecipante') || ' ' || (r ->> 'punti_totali')
                    order by ordine)
   from pubblicazione, jsonb_array_elements(p -> 'classifica') with ordinality as c (r, ordine)),
  array['1 anna_clas 176.0', '2 luca_clas 172.5', '3 mario_clas 162.5', '4 beppe_clas 54.5', '5 nuovo_clas 0.0'],
  'restituisce la classifica riordinata');

select is(
  (select p -> 'classifica' -> 0 from pubblicazione),
  '{"posizione": 1, "partecipante": "anna_clas", "nome_squadra": "Volpi", "punti_totali": 176.0, "punti_giornata": 15.0}'::jsonb,
  'ogni riga dice posizione, partecipante, squadra, totale e punti della giornata');

select is(
  (select p -> 'classifica' -> 4 -> 'punti_giornata' from pubblicazione),
  '0'::jsonb, 'chi non ha schede ha 0 punti nella giornata');

select is(
  (select count(*) from jsonb_array_elements(
     public.giornate_da_calcolare('a5aaaaaa-0000-0000-0000-000000000001') -> 'giornate')),
  0::bigint, 'la giornata pubblicata non è più tra quelle da calcolare');

select throws_ok(
  $$select public.calcola_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  'P0001', 'La giornata è già stata pubblicata', 'dopo la pubblicazione non si ricalcola');

-- nuovo tentativo dopo una pubblicazione riuscita (risposta persa)
select throws_ok(
  $$select public.pubblica_giornata('a5cccccc-0000-0000-0000-000000000013')$$,
  'P0001', 'La giornata è già stata pubblicata', 'non si pubblica due volte');

select is(
  (select punteggio_totale from public.partecipazione where id = 'a5bbbbbb-0000-0000-0000-000000000003'),
  176::numeric, 'e i punti non vengono aggiunti di nuovo');

-- ---------------------------------------------------------------
-- dopo la pubblicazione (TC_4.3_2, passo 3)
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a5222222-2222-2222-2222-222222222222"}';

select is(
  (select array_agg(posizione || ' ' || nome_utente::text || ' ' || punteggio_totale order by posizione, nome_utente)
   from public.classifica_di_lega where lega_id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  array['1 anna_clas 176.0', '2 luca_clas 172.5', '3 mario_clas 162.5', '4 beppe_clas 54.5', '5 nuovo_clas 0.0'],
  'il fanta-allenatore vede la classifica aggiornata e riordinata');

select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a5cccccc-0000-0000-0000-000000000013' and punteggio is not null),
  8::bigint, 'dopo la pubblicazione i partecipanti vedono i punteggi');

reset role;
set local request.jwt.claims = '{}';

select is(
  (select punteggio_totale from public.partecipazione where id = 'a5bbbbbb-0000-0000-0000-000000000006'),
  0::numeric, 'le altre leghe non cambiano');

-- a pari punti stessa posizione
update public.partecipazione set punteggio_totale = 176
where id = 'a5bbbbbb-0000-0000-0000-000000000002';
set local role authenticated;
set local request.jwt.claims = '{"sub": "a5222222-2222-2222-2222-222222222222"}';

select is(
  (select array_agg(posizione order by posizione, nome_utente)
   from public.classifica_di_lega where lega_id = 'a5aaaaaa-0000-0000-0000-000000000001'),
  array[1, 1, 3, 4, 5],
  'a pari punti stessa posizione, poi si salta');

select * from finish();
rollback;
