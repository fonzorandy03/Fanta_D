-- Dettaglio dei punteggi di una scheda (US_FD_08, FD-RF-08)
-- Si esegue con: npx supabase test db
-- Numeri dei casi TC_4.4: regolamento +3 / -0,5 / +5, partita 2-1.
--   TC_4.4_1: luca pronostica 2-1 e schiera Vitale (1 gol), Amato (1 gol),
--             Grimaldi (1 ammonizione), Cerullo e Sorrentino (niente):
--             +5, +3, -0,5, 0, 0, +3 = 10,5
--   TC_4.4_2: anna non ha compilato la scheda della 12ª giornata: totale 0.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Dettaglio');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from public.girone g
cross join (values ('Dettaglio Roccalbese'), ('Dettaglio Fontebella')) as s (nome)
where g.nome = 'Girone Dettaglio';

-- 10ª: 2-1; 11ª: 1-0 (sarà solo calcolata); 12ª: 0-0
insert into public.partita
  (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato,
   gol_casa, gol_ospite, statistiche_disponibili)
overriding system value
select m.id, m.giornata, now() - interval '2 days', casa.id, ospite.id, 'conclusa', m.gol_casa, m.gol_ospite, true
from (values
  (9601, 10, 2, 1),
  (9603, 11, 1, 0),
  (9602, 12, 0, 0)
) as m (id, giornata, gol_casa, gol_ospite)
join public.squadra casa on casa.nome = 'Dettaglio Roccalbese'
join public.squadra ospite on ospite.nome = 'Dettaglio Fontebella';

insert into public.calciatore (nome, cognome, ruolo, squadra_id)
select c.nome, c.cognome, c.ruolo, s.id
from (values
  ('Dettaglio Roccalbese', 'Marco', 'Vitale', 'attaccante'),
  ('Dettaglio Roccalbese', 'Pasquale', 'Grimaldi', 'difensore'),
  ('Dettaglio Roccalbese', 'Fabio', 'Cerullo', 'portiere'),
  ('Dettaglio Roccalbese', 'Carmine', 'Esposito', 'centrocampista'),
  ('Dettaglio Fontebella', 'Alessio', 'Sorrentino', 'difensore'),
  ('Dettaglio Fontebella', 'Gianluca', 'Amato', 'attaccante'),
  ('Dettaglio Fontebella', 'Luigi', 'Bruno', 'portiere')
) as c (squadra, nome, cognome, ruolo)
join public.squadra s on s.nome = c.squadra;

-- 10ª giornata: Vitale e Amato un gol, Grimaldi un'ammonizione
insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni)
select 9601, c.id, v.gol, v.ammonizioni
from (values ('Vitale', 1, 0), ('Amato', 1, 0), ('Grimaldi', 0, 1)) as v (cognome, gol, ammonizioni)
join public.calciatore c on c.cognome = v.cognome
join public.squadra s on s.id = c.squadra_id and s.nome like 'Dettaglio %';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a8111111-1111-1111-1111-111111111111'::uuid, 'mario.det@test.it', 'mario_det'),
  ('a8222222-2222-2222-2222-222222222222'::uuid, 'luca.det@test.it', 'luca_det'),
  ('a8333333-3333-3333-3333-333333333333'::uuid, 'anna.det@test.it', 'anna_det'),
  ('a8444444-4444-4444-4444-444444444444'::uuid, 'altro.det@test.it', 'altro_det'),
  ('a8555555-5555-5555-5555-555555555555'::uuid, 'estr.det@test.it', 'estr_det'),
  ('a8666666-6666-6666-6666-666666666666'::uuid, 'admin.det@test.it', 'admin_det')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Dettaglio Roccalbese';

update public.utente set tipo_account = 'amministratore'
where id = 'a8666666-6666-6666-6666-666666666666';

-- 01: la lega dei casi TC_4.4; 02: un'altra lega
insert into public.lega (id, nome, girone_id)
select l.id, l.nome, g.id
from (values
  ('a8aaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega Dettaglio'),
  ('a8aaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega Altrui')
) as l (id, nome)
join public.girone g on g.nome = 'Girone Dettaglio';

-- regolamento della lega dei casi: +3 / -0,5 / +5
insert into public.regolamento (lega_id, bonus_gol, malus_ammonizione, bonus_pronostico_esatto) values
  ('a8aaaaaa-0000-0000-0000-000000000001', 3, -0.5, 5),
  ('a8aaaaaa-0000-0000-0000-000000000002', 3, -0.5, 5);

insert into public.partecipazione (id, utente_id, lega_id, ruolo) values
  ('a8bbbbbb-0000-0000-0000-000000000001', 'a8111111-1111-1111-1111-111111111111', 'a8aaaaaa-0000-0000-0000-000000000001', 'presidente'),
  ('a8bbbbbb-0000-0000-0000-000000000002', 'a8222222-2222-2222-2222-222222222222', 'a8aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('a8bbbbbb-0000-0000-0000-000000000003', 'a8333333-3333-3333-3333-333333333333', 'a8aaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('a8bbbbbb-0000-0000-0000-000000000004', 'a8444444-4444-4444-4444-444444444444', 'a8aaaaaa-0000-0000-0000-000000000002', 'presidente');

insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('a8cccccc-0000-0000-0000-000000000010', 'a8aaaaaa-0000-0000-0000-000000000001', 10, 'aperta'),
  ('a8cccccc-0000-0000-0000-000000000011', 'a8aaaaaa-0000-0000-0000-000000000001', 11, 'aperta'),
  ('a8cccccc-0000-0000-0000-000000000012', 'a8aaaaaa-0000-0000-0000-000000000001', 12, 'aperta');

insert into public.selezione (giornata_id, partita_id) values
  ('a8cccccc-0000-0000-0000-000000000010', 9601),
  ('a8cccccc-0000-0000-0000-000000000011', 9603),
  ('a8cccccc-0000-0000-0000-000000000012', 9602);

-- schede (con l'id scelto, per schierare i calciatori)
--   10ª: luca 2-1 (TC_4.4_1)
--   11ª: luca 1-0, giornata solo calcolata
--   12ª: anna non compila (TC_4.4_2)
insert into public.scheda_di_giornata
  (id, lega_id, giornata_id, partecipazione_id, partita_id, stato,
   gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio) values
  ('a8dddddd-0000-0000-0000-000000000010', 'a8aaaaaa-0000-0000-0000-000000000001',
   'a8cccccc-0000-0000-0000-000000000010', 'a8bbbbbb-0000-0000-0000-000000000002', 9601,
   'salvata', 2, 1, now() - interval '3 days'),
  ('a8dddddd-0000-0000-0000-000000000011', 'a8aaaaaa-0000-0000-0000-000000000001',
   'a8cccccc-0000-0000-0000-000000000011', 'a8bbbbbb-0000-0000-0000-000000000002', 9603,
   'salvata', 1, 0, now() - interval '3 days'),
  ('a8dddddd-0000-0000-0000-000000000012', 'a8aaaaaa-0000-0000-0000-000000000001',
   'a8cccccc-0000-0000-0000-000000000012', 'a8bbbbbb-0000-0000-0000-000000000003', 9602,
   'da_compilare', null, null, null);

insert into public.schieramento (scheda_id, calciatore_id)
select sc.scheda, c.id
from (values
  ('a8dddddd-0000-0000-0000-000000000010'::uuid, 'Vitale'),
  ('a8dddddd-0000-0000-0000-000000000010'::uuid, 'Grimaldi'),
  ('a8dddddd-0000-0000-0000-000000000010'::uuid, 'Cerullo'),
  ('a8dddddd-0000-0000-0000-000000000010'::uuid, 'Sorrentino'),
  ('a8dddddd-0000-0000-0000-000000000010'::uuid, 'Amato'),
  ('a8dddddd-0000-0000-0000-000000000011'::uuid, 'Vitale'),
  ('a8dddddd-0000-0000-0000-000000000011'::uuid, 'Esposito'),
  ('a8dddddd-0000-0000-0000-000000000011'::uuid, 'Cerullo'),
  ('a8dddddd-0000-0000-0000-000000000011'::uuid, 'Sorrentino'),
  ('a8dddddd-0000-0000-0000-000000000011'::uuid, 'Bruno')
) as sc (scheda, cognome)
join public.calciatore c on c.cognome = sc.cognome
join public.squadra s on s.id = c.squadra_id and s.nome like 'Dettaglio %';

-- Il Presidente calcola la 10ª, la 11ª e la 12ª e pubblica la 10ª e la 12ª:
-- la 11ª resta calcolata e non pubblicata.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a8111111-1111-1111-1111-111111111111"}';

select lives_ok($$select public.calcola_giornata('a8cccccc-0000-0000-0000-000000000010')$$,
  'il Presidente calcola la 10ª giornata');
select lives_ok($$select public.pubblica_giornata('a8cccccc-0000-0000-0000-000000000010')$$,
  'il Presidente pubblica la 10ª giornata');
select lives_ok($$select public.calcola_giornata('a8cccccc-0000-0000-0000-000000000012')$$,
  'il Presidente calcola la 12ª giornata');
select lives_ok($$select public.pubblica_giornata('a8cccccc-0000-0000-0000-000000000012')$$,
  'il Presidente pubblica la 12ª giornata');
select lives_ok($$select public.calcola_giornata('a8cccccc-0000-0000-0000-000000000011')$$,
  'il Presidente calcola la 11ª giornata, che resta da pubblicare');

-- ---------------------------------------------------------------
-- chi non partecipa NON legge il dettaglio
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010')$$,
  '42501', null, 'senza accesso NON si legge il dettaglio');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a8444444-4444-4444-4444-444444444444"}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010')$$,
  '42501', 'Solo i partecipanti della lega possono consultare i punteggi',
  'il Presidente di un''altra lega NON legge il dettaglio');

set local request.jwt.claims = '{"sub": "a8555555-5555-5555-5555-555555555555"}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010')$$,
  '42501', 'Solo i partecipanti della lega possono consultare i punteggi',
  'chi non partecipa a nessuna lega NON legge il dettaglio');

set local request.jwt.claims = '{"sub": "a8666666-6666-6666-6666-666666666666"}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010')$$,
  '42501', 'Solo i partecipanti della lega possono consultare i punteggi',
  'un amministratore che non partecipa NON legge il dettaglio');

set local request.jwt.claims = '{"sub": "a8222222-2222-2222-2222-222222222222"}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-0000000000ff')$$,
  '42501', 'Solo i partecipanti della lega possono consultare i punteggi',
  'una scheda che non esiste è rifiutata');

select throws_ok(
  $$select public.dettaglio_punteggio_scheda(null)$$,
  '42501', 'Solo i partecipanti della lega possono consultare i punteggi',
  'senza scheda non si legge niente');

select throws_ok(
  $$select public.punti_dei_calciatori('a8dddddd-0000-0000-0000-000000000010')$$,
  '42501', null, 'la funzione interna dei punti NON si chiama dall''app');

-- ---------------------------------------------------------------
-- giornata calcolata e non pubblicata: nessun dettaglio, per nessuno
-- ---------------------------------------------------------------
select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000011')$$,
  'P0001', 'I punteggi di questa giornata non sono ancora pubblicati',
  'il proprietario NON legge il dettaglio di una giornata non pubblicata');

set local request.jwt.claims = '{"sub": "a8111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000011')$$,
  'P0001', 'I punteggi di questa giornata non sono ancora pubblicati',
  'nemmeno il Presidente legge il dettaglio di una giornata non pubblicata');

-- ---------------------------------------------------------------
-- TC_4.4_1: luca, punteggi della 10ª pubblicati
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a8222222-2222-2222-2222-222222222222"}';

create temp table dettaglio on commit drop as
select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010') as d;

select is((select d ->> 'lega' from dettaglio), 'Lega Dettaglio', 'dice il nome della lega');
select is((select (d ->> 'numero_giornata')::int from dettaglio), 10, 'dice la giornata');
select is(
  (select (d ->> 'squadra_casa') || ' ' || (d ->> 'gol_casa') || '-' || (d ->> 'gol_ospite') || ' ' || (d ->> 'squadra_ospite')
   from dettaglio),
  'Dettaglio Roccalbese 2-1 Dettaglio Fontebella', 'dice squadre e risultato reale');

select is((select (d ->> 'gol_casa_pronostico') || '-' || (d ->> 'gol_ospite_pronostico') from dettaglio),
  '2-1', 'dice il pronostico');

select is((select (d ->> 'punti_pronostico')::numeric from dettaglio), 5::numeric,
  'TC_4.4_1: pronostico esatto +5');

select is(
  (select array_agg((r ->> 'cognome') || ' ' || (r ->> 'punti') order by ordine)
   from dettaglio, jsonb_array_elements(d -> 'calciatori') with ordinality as x (r, ordine)),
  array['Cerullo 0.0', 'Grimaldi -0.5', 'Vitale 3.0', 'Amato 3.0', 'Sorrentino 0.0'],
  'TC_4.4_1: i punti dei cinque calciatori, prima la squadra di casa');

select is(
  (select array_agg((r ->> 'cognome') || ' ' || (r ->> 'gol') || ' ' || (r ->> 'ammonizioni') order by ordine)
   from dettaglio, jsonb_array_elements(d -> 'calciatori') with ordinality as x (r, ordine)),
  array['Cerullo 0 0', 'Grimaldi 0 1', 'Vitale 1 0', 'Amato 1 0', 'Sorrentino 0 0'],
  'gol e ammonizioni di ognuno (Cerullo e Sorrentino senza riga in prestazione)');

select is((select d -> 'calciatori' -> 0 ->> 'squadra' from dettaglio), 'Dettaglio Roccalbese',
  'ogni calciatore dice la sua squadra');

select is((select (d ->> 'totale')::numeric from dettaglio), 10.5::numeric,
  'TC_4.4_1: Totale scheda 10,5');

select is(
  (select (d ->> 'punti_pronostico')::numeric + sum((r ->> 'punti')::numeric)
   from dettaglio, jsonb_array_elements(d -> 'calciatori') r group by d),
  (select (d ->> 'totale')::numeric from dettaglio),
  'la somma delle righe è uguale al totale della scheda');

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a8dddddd-0000-0000-0000-000000000010'),
  10.5::numeric, 'e uguale al punteggio salvato dal calcolo');

select is((select d -> 'regolamento' from dettaglio),
  '{"bonus_gol": 3.0, "malus_ammonizione": -0.5, "bonus_pronostico_esatto": 5.0}'::jsonb,
  'TC_4.4_1: la nota riporta Gol +3 e Ammonizione -0,5');

select is((select d -> 'compilata' from dettaglio), 'true'::jsonb, 'la scheda è compilata');

-- gli altri partecipanti leggono il dettaglio di una giornata pubblicata
set local request.jwt.claims = '{"sub": "a8333333-3333-3333-3333-333333333333"}';

select is((public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010') ->> 'totale')::numeric,
  10.5::numeric, 'un altro partecipante legge il dettaglio, come ammette la policy');

set local request.jwt.claims = '{"sub": "a8111111-1111-1111-1111-111111111111"}';

select is((public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000010') ->> 'totale')::numeric,
  10.5::numeric, 'il Presidente legge il dettaglio di una giornata pubblicata');

-- ---------------------------------------------------------------
-- TC_4.4_2: anna non ha compilato la scheda della 12ª
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a8333333-3333-3333-3333-333333333333"}';

create temp table dettaglio_vuoto on commit drop as
select public.dettaglio_punteggio_scheda('a8dddddd-0000-0000-0000-000000000012') as d;

select is((select (d ->> 'totale')::numeric from dettaglio_vuoto), 0::numeric,
  'TC_4.4_2: Totale scheda 0');
select is((select d -> 'compilata' from dettaglio_vuoto), 'false'::jsonb,
  'la scheda non è compilata');
select is((select d -> 'gol_casa_pronostico' from dettaglio_vuoto), 'null'::jsonb,
  'senza pronostico');
select is((select (d ->> 'punti_pronostico')::numeric from dettaglio_vuoto), 0::numeric,
  'il pronostico non dà punti');
select is((select d -> 'calciatori' from dettaglio_vuoto), '[]'::jsonb,
  'nessun calciatore schierato');

-- ---------------------------------------------------------------
-- le mie schede: i punti ci sono solo per le giornate pubblicate
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a8222222-2222-2222-2222-222222222222"}';

create temp table elenco on commit drop as
select public.mie_schede('a8aaaaaa-0000-0000-0000-000000000001') as e;

select is(
  (select array_agg((g ->> 'numero') || ' ' || (g ->> 'pubblicata') order by (g ->> 'numero')::int desc)
   from elenco, jsonb_array_elements(e -> 'giornate') g),
  array['11 false', '10 true'], 'ogni giornata dice se è pubblicata');

select is(
  (select (g -> 'schede' -> 0 ->> 'punteggio')::numeric
   from elenco, jsonb_array_elements(e -> 'giornate') g where g ->> 'numero' = '10'),
  10.5::numeric, 'la giornata pubblicata porta il punteggio della scheda');

select ok(
  (select not (g -> 'schede' -> 0) ? 'punteggio'
   from elenco, jsonb_array_elements(e -> 'giornate') g where g ->> 'numero' = '11'),
  'la giornata calcolata e non pubblicata non porta nemmeno il campo del punteggio');

select is(
  (select g -> 'schede' -> 0 ->> 'gol_casa'
   from elenco, jsonb_array_elements(e -> 'giornate') g where g ->> 'numero' = '10'),
  '2', 'i campi di prima ci sono ancora (pronostico)');

select is((select e ->> 'lega' from elenco), 'Lega Dettaglio', 'e anche il nome della lega');

-- ---------------------------------------------------------------
-- il calcolo non è cambiato: la 11ª, calcolata e non pubblicata, vale
--   pronostico 1-0 uguale al risultato: +5; nessun calciatore a segno: 0
-- Lo legge il Presidente: il proprietario non vede i punti prima della pubblicazione.
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a8111111-1111-1111-1111-111111111111"}';

select is(
  (select punteggio from public.scheda_di_giornata where id = 'a8dddddd-0000-0000-0000-000000000011'),
  5::numeric, 'il calcolo salva ancora il punteggio atteso (pronostico esatto, nessun calciatore a segno)');

select * from finish();
rollback;
