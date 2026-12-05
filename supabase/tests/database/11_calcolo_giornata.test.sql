-- Assegnazione dei punti ai calciatori (US_FD_26, UC-FD-07 passi 1-6)
-- Si esegue con: npx supabase test db
-- Numeri dei casi TC_4.1: regolamento +3 / -0,5 / 5, Solofra - Sarnese 2-1,
-- Rossi 1 gol, Esposito 1 ammonizione.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Calcolo');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from public.girone g
cross join (values ('Calcolo Solofra'), ('Calcolo Sarnese'), ('Calcolo Cavese'), ('Calcolo Nocerina'))
  as s (nome)
where g.nome = 'Girone Calcolo';

-- 9301 e 9302: giornata 12, conclusa (di 9302 mancano le statistiche)
-- 9303: giornata 13, ancora da giocare; 9304: giornata 11, già pubblicata
insert into public.partita
  (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato,
   gol_casa, gol_ospite, statistiche_disponibili)
overriding system value
select m.id, m.numero, now() + m.quando, casa.id, ospite.id, m.stato, m.gc, m.go, m.statistiche
from (values
  (9301, 12, interval '-2 days', 'Calcolo Solofra', 'Calcolo Sarnese', 'conclusa', 2, 1, true),
  (9302, 12, interval '-2 days', 'Calcolo Cavese', 'Calcolo Nocerina', 'conclusa', 0, 0, false),
  (9303, 13, interval '5 days', 'Calcolo Solofra', 'Calcolo Cavese', 'programmata', null::int, null::int, false),
  (9304, 11, interval '-9 days', 'Calcolo Sarnese', 'Calcolo Nocerina', 'conclusa', 1, 0, true)
) as m (id, numero, quando, casa, ospite, stato, gc, go, statistiche)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

insert into public.calciatore (id, nome, cognome, ruolo, squadra_id)
overriding system value
select c.id, 'Nome', c.cognome, 'difensore', s.id
from (values
  (9301, 'Rossi', 'Calcolo Solofra'), (9302, 'Esposito', 'Calcolo Solofra'),
  (9303, 'Ferrara', 'Calcolo Solofra'), (9311, 'Romano', 'Calcolo Sarnese'),
  (9312, 'Gallo', 'Calcolo Sarnese'), (9313, 'Conti', 'Calcolo Sarnese'),
  (9321, 'Greco', 'Calcolo Cavese'), (9322, 'Bruno', 'Calcolo Cavese'),
  (9323, 'Villa', 'Calcolo Cavese'), (9331, 'Neri', 'Calcolo Nocerina'),
  (9332, 'Serra', 'Calcolo Nocerina')
) as c (id, cognome, squadra)
join public.squadra s on s.nome = c.squadra;

-- Conti segna ma non è schierato; Greco ha due ammonizioni nella 9302.
-- Ferrara, Romano e Gallo non hanno righe: valgono 0.
insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni) values
  (9301, 9301, 1, 0), (9301, 9302, 0, 1), (9301, 9313, 1, 0),
  (9302, 9321, 0, 2),
  -- una prestazione di Rossi in un'altra partita non conta per la 9301
  (9304, 9301, 3, 0);

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a4111111-1111-1111-1111-111111111111'::uuid, 'mario.calc@test.it', 'mario_calc'),
  ('a4222222-2222-2222-2222-222222222222'::uuid, 'luca.calc@test.it', 'luca_calc'),
  ('a4333333-3333-3333-3333-333333333333'::uuid, 'anna.calc@test.it', 'anna_calc'),
  ('a4444444-4444-4444-4444-444444444444'::uuid, 'altro.calc@test.it', 'altro_calc'),
  ('a4555555-5555-5555-5555-555555555555'::uuid, 'estr.calc@test.it', 'estr_calc')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Calcolo Solofra';

insert into public.lega (id, nome, girone_id)
select l.id, l.nome, g.id
from (values
  ('a4aaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega Calcolo'),
  ('a4aaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega Altrui')
) as l (id, nome)
join public.girone g on g.nome = 'Girone Calcolo';

insert into public.regolamento (lega_id, bonus_gol, malus_ammonizione, bonus_pronostico_esatto) values
  ('a4aaaaaa-0000-0000-0000-000000000001', 3, -0.5, 5),
  ('a4aaaaaa-0000-0000-0000-000000000002', 3, -0.5, 5);

insert into public.partecipazione (id, utente_id, lega_id, ruolo) values
  ('a4bbbbbb-0000-0000-0000-000000000001', 'a4111111-1111-1111-1111-111111111111', 'a4aaaaaa-0000-0000-0000-000000000001', 'presidente'),
  ('a4bbbbbb-0000-0000-0000-000000000002', 'a4222222-2222-2222-2222-222222222222', 'a4aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('a4bbbbbb-0000-0000-0000-000000000003', 'a4333333-3333-3333-3333-333333333333', 'a4aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('a4bbbbbb-0000-0000-0000-000000000004', 'a4444444-4444-4444-4444-444444444444', 'a4aaaaaa-0000-0000-0000-000000000002', 'presidente');

insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('a4cccccc-0000-0000-0000-000000000012', 'a4aaaaaa-0000-0000-0000-000000000001', 12, 'aperta'),
  ('a4cccccc-0000-0000-0000-000000000013', 'a4aaaaaa-0000-0000-0000-000000000001', 13, 'aperta'),
  ('a4cccccc-0000-0000-0000-000000000011', 'a4aaaaaa-0000-0000-0000-000000000001', 11, 'conclusa');

insert into public.selezione (giornata_id, partita_id) values
  ('a4cccccc-0000-0000-0000-000000000012', 9301),
  ('a4cccccc-0000-0000-0000-000000000012', 9302),
  ('a4cccccc-0000-0000-0000-000000000013', 9303),
  ('a4cccccc-0000-0000-0000-000000000011', 9304);

-- schede della giornata 12
--   01 luca, 9301, pronostico 1-1 (TC_4.1_4)
--   02 mario, 9301, pronostico 2-1 (TC_4.1_5)
--   03 anna, 9301, non compilata (TC_4.1_3)
--   04 luca, 9302, pronostico 0-0 esatto con un calciatore ammonito due volte
insert into public.scheda_di_giornata
  (id, lega_id, giornata_id, partecipazione_id, partita_id, stato,
   gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio)
values
  ('a4dddddd-0000-0000-0000-000000000001', 'a4aaaaaa-0000-0000-0000-000000000001', 'a4cccccc-0000-0000-0000-000000000012', 'a4bbbbbb-0000-0000-0000-000000000002', 9301, 'salvata', 1, 1, now() - interval '3 days'),
  ('a4dddddd-0000-0000-0000-000000000002', 'a4aaaaaa-0000-0000-0000-000000000001', 'a4cccccc-0000-0000-0000-000000000012', 'a4bbbbbb-0000-0000-0000-000000000001', 9301, 'salvata', 2, 1, now() - interval '3 days'),
  ('a4dddddd-0000-0000-0000-000000000003', 'a4aaaaaa-0000-0000-0000-000000000001', 'a4cccccc-0000-0000-0000-000000000012', 'a4bbbbbb-0000-0000-0000-000000000003', 9301, 'da_compilare', null, null, null),
  ('a4dddddd-0000-0000-0000-000000000004', 'a4aaaaaa-0000-0000-0000-000000000001', 'a4cccccc-0000-0000-0000-000000000012', 'a4bbbbbb-0000-0000-0000-000000000002', 9302, 'salvata', 0, 0, now() - interval '3 days');

insert into public.schieramento (scheda_id, calciatore_id)
select s.id, c.id
from (values ('a4dddddd-0000-0000-0000-000000000001'::uuid),
             ('a4dddddd-0000-0000-0000-000000000002'::uuid)) as s (id)
cross join (values (9301), (9302), (9303), (9311), (9312)) as c (id);
insert into public.schieramento (scheda_id, calciatore_id)
select 'a4dddddd-0000-0000-0000-000000000004', c.id
from (values (9321), (9322), (9323), (9331), (9332)) as c (id);

-- ---------------------------------------------------------------
-- utente non autenticato
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'senza accesso NON si leggono le giornate da calcolare');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  '42501', null, 'senza accesso NON si calcola');

-- ---------------------------------------------------------------
-- fanta-allenatore, presidente di un'altra lega, estraneo
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a4222222-2222-2222-2222-222222222222"}';

select throws_ok(
  $$select public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'il fanta-allenatore NON legge le giornate da calcolare');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'il fanta-allenatore NON calcola');

select throws_ok(
  $$select * from public.punti_delle_schede('a4cccccc-0000-0000-0000-000000000012')$$,
  '42501', null, 'la funzione interna dei punti non si chiama dall''app');

set local request.jwt.claims = '{"sub": "a4444444-4444-4444-4444-444444444444"}';

select throws_ok(
  $$select public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'il Presidente di un''altra lega NON legge le giornate');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'il Presidente di un''altra lega NON calcola');

set local request.jwt.claims = '{"sub": "a4555555-5555-5555-5555-555555555555"}';

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'chi non partecipa NON calcola');

-- ---------------------------------------------------------------
-- Presidente: elenco e controlli del passo 4
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a4111111-1111-1111-1111-111111111111"}';

select is(
  public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001') ->> 'lega', 'Lega Calcolo',
  'l''elenco dice il nome della lega');

select is(
  (select array_agg((g ->> 'numero')::int)
   from jsonb_array_elements(public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001') -> 'giornate') g),
  array[12],
  'in elenco solo le giornate concluse e non pubblicate');

select is(
  public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001') -> 'giornate' -> 0 ->> 'statistiche_disponibili',
  'false', 'la giornata 12 risulta senza tutte le statistiche');

select is(
  public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001') -> 'giornate' -> 0 -> 'partite_senza_statistiche',
  '["Calcolo Cavese – Calcolo Nocerina"]'::jsonb, 'e dice di quale partita mancano');

select throws_ok(
  $$select public.calcola_giornata(null)$$,
  'P0001', 'Seleziona una giornata da calcolare', 'TC_4.1_1: nessuna giornata selezionata');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000099')$$,
  '42501', 'Solo il Presidente di Lega può calcolare la giornata',
  'una giornata che non esiste è rifiutata');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  'P0001', 'I dati della giornata non sono ancora disponibili. Riprova più tardi.',
  'TC_4.1_2: statistiche di una partita non disponibili');

select is(
  (select count(punteggio) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012'),
  0::bigint, 'il calcolo rifiutato non salva nessun punteggio');

select is(
  (select stato from public.giornata_di_lega where id = 'a4cccccc-0000-0000-0000-000000000012'),
  'aperta', 'e non cambia lo stato della giornata');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000013')$$,
  'P0001', 'Le partite della giornata non sono ancora concluse',
  'una giornata non conclusa non si calcola');

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000011')$$,
  'P0001', 'La giornata è già stata pubblicata', 'una giornata pubblicata non si ricalcola');

-- prima del calcolo il fanta-allenatore legge le proprie schede
set local request.jwt.claims = '{"sub": "a4222222-2222-2222-2222-222222222222"}';
select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012'),
  2::bigint, 'prima del calcolo il fanta-allenatore legge le proprie schede');

-- come sistema: arrivano le statistiche
reset role;
update public.partita set statistiche_disponibili = true where id = 9302;

-- ---------------------------------------------------------------
-- Presidente: calcolo
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a4111111-1111-1111-1111-111111111111"}';

create temp table riepilogo on commit drop as
select s
from jsonb_array_elements(public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012') -> 'schede') s;

select is((select count(*) from riepilogo), 4::bigint, 'il riepilogo ha una riga per scheda');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a4dddddd-0000-0000-0000-000000000003'),
  0::numeric, 'TC_4.1_3: una scheda non compilata vale 0');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a4dddddd-0000-0000-0000-000000000001'),
  2.5::numeric, 'TC_4.1_4: pronostico sbagliato, (1 x 3) + (1 x -0,5) = 2,5');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a4dddddd-0000-0000-0000-000000000002'),
  7.5::numeric, 'TC_4.1_5: pronostico esatto, 5 + 3 - 0,5 = 7,5');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a4dddddd-0000-0000-0000-000000000004'),
  4::numeric, 'pronostico esatto con due ammonizioni: 5 - 1 = 4');

select is(
  (select array[(s ->> 'punti_pronostico')::numeric, (s ->> 'punti_calciatori')::numeric, (s ->> 'totale')::numeric]
   from riepilogo where s ->> 'id' = 'a4dddddd-0000-0000-0000-000000000002'),
  array[5, 2.5, 7.5]::numeric[], 'il riepilogo separa punti del pronostico e dei calciatori');

select is(
  (select jsonb_build_array(s -> 'partecipante', s -> 'squadra_casa', s -> 'gol_casa', s -> 'gol_ospite',
                            s -> 'gol_casa_pronostico', s -> 'gol_ospite_pronostico')
   from riepilogo where s ->> 'id' = 'a4dddddd-0000-0000-0000-000000000001'),
  '["luca_calc", "Calcolo Solofra", 2, 1, 1, 1]'::jsonb,
  'il riepilogo dice partecipante, partita, risultato reale e pronostico');

select is(
  (select stato from public.giornata_di_lega where id = 'a4cccccc-0000-0000-0000-000000000012'),
  'calcolata', 'la giornata passa a calcolata');

select is(
  public.giornate_da_calcolare('a4aaaaaa-0000-0000-0000-000000000001') -> 'giornate' -> 0 ->> 'calcolata',
  'true', 'resta in elenco come già calcolata finché non è pubblicata');

select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012' and punteggio is not null),
  4::bigint, 'il Presidente legge tutti i punteggi');

-- ---------------------------------------------------------------
-- fino alla pubblicazione i punteggi li vede solo il Presidente
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a4222222-2222-2222-2222-222222222222"}';

select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012'),
  0::bigint, 'il fanta-allenatore NON legge direttamente le schede calcolate');

select is(
  (select count(*) from public.schieramento
   where scheda_id = 'a4dddddd-0000-0000-0000-000000000001'),
  0::bigint, 'e nemmeno i loro calciatori');

select unalike(
  public.mie_schede('a4aaaaaa-0000-0000-0000-000000000001')::text, '%punteggio%',
  'mie_schede non contiene punteggi');

select unalike(
  public.dettaglio_scheda('a4dddddd-0000-0000-0000-000000000001')::text, '%punteggio%',
  'dettaglio_scheda non contiene il punteggio');

select is(
  public.dettaglio_scheda('a4dddddd-0000-0000-0000-000000000001') ->> 'chiusa', 'true',
  'una scheda calcolata si apre ancora, in sola lettura');

select throws_ok(
  $$update public.scheda_di_giornata set punteggio = 50$$,
  '42501', null, 'il fanta-allenatore NON scrive i punteggi');

-- ---------------------------------------------------------------
-- ricalcolo: statistiche e regolamento corretti
-- ---------------------------------------------------------------
reset role;
update public.prestazione set gol = 2 where partita_id = 9301 and calciatore_id = 9301;
update public.regolamento set malus_ammonizione = -1
where lega_id = 'a4aaaaaa-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "a4111111-1111-1111-1111-111111111111"}';

select lives_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  'una giornata calcolata e non pubblicata si ricalcola');

select is(
  (select array_agg(punteggio order by id) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012'),
  array[5, 10, 0, 3]::numeric[],
  'il ricalcolo usa le statistiche e il regolamento aggiornati');

-- se le statistiche vengono ritirate il ricalcolo è rifiutato e i punti restano
reset role;
update public.partita set statistiche_disponibili = false where id = 9302;
set local role authenticated;
set local request.jwt.claims = '{"sub": "a4111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  'P0001', 'I dati della giornata non sono ancora disponibili. Riprova più tardi.',
  'senza statistiche non si ricalcola');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a4dddddd-0000-0000-0000-000000000002'),
  10::numeric, 'i punteggi precedenti restano');

-- ---------------------------------------------------------------
-- dopo la pubblicazione (US_FD_10)
-- ---------------------------------------------------------------
reset role;
update public.giornata_di_lega set stato = 'conclusa' where id = 'a4cccccc-0000-0000-0000-000000000012';
set local role authenticated;
set local request.jwt.claims = '{"sub": "a4222222-2222-2222-2222-222222222222"}';

select is(
  (select count(*) from public.scheda_di_giornata
   where giornata_id = 'a4cccccc-0000-0000-0000-000000000012' and punteggio is not null),
  4::bigint, 'a giornata conclusa i partecipanti vedono i punteggi di tutti');

set local request.jwt.claims = '{"sub": "a4111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.calcola_giornata('a4cccccc-0000-0000-0000-000000000012')$$,
  'P0001', 'La giornata è già stata pubblicata', 'dopo la pubblicazione non si ricalcola');

select * from finish();
rollback;
