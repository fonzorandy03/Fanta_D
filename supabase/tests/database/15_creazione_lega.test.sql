-- Creazione della lega con regolamento e girone (UC-FD-01, card US_FD_03,
-- US_FD_11 e US_FD_38): casi TC_2.1_3-8 e TC_2.1_10 nel database.
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
-- il Girone G dei casi di test c'è già se si caricano i dati di prova
insert into public.girone (nome) values ('Girone G') on conflict (nome) do nothing;
insert into public.squadra (nome, citta, girone_id)
select 'Test Creazione', 'Avellino', id from public.girone where nome = 'Girone G';

-- mario.rossi92 dei casi di test, con un nome che non si scontra con il seed
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('15111111-1111-1111-1111-111111111111'::uuid, 'tc21.mario@test.it', 'tc21_mario'),
  ('15222222-2222-2222-2222-222222222222'::uuid, 'tc21.estraneo@test.it', 'tc21_estraneo')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Creazione';


-- come mario
set local role authenticated;
set local request.jwt.claims = '{"sub": "15111111-1111-1111-1111-111111111111"}';

-- ---------------------------------------------------------------
-- TC_2.1_10: tutto valido
-- ---------------------------------------------------------------
select lives_ok(
  $$select set_config('test.lega', public.crea_lega('Lega dell’Irpinia',
      (select id from public.girone where nome = 'Girone G'), 3, -0.5, 5)::text, true)$$,
  'TC_2.1_10 la lega si crea');

select results_eq(
  $$select l.nome::text, g.nome::text from public.lega l join public.girone g on g.id = l.girone_id
    where l.id = current_setting('test.lega')::uuid$$,
  $$values ('Lega dell’Irpinia', 'Girone G')$$,
  'TC_2.1_10 la lega ha il nome e il Girone G scelti');

select results_eq(
  $$select bonus_gol, malus_ammonizione, bonus_pronostico_esatto from public.regolamento
    where lega_id = current_setting('test.lega')::uuid$$,
  $$values (3.0, -0.5, 5.0)$$,
  'TC_2.1_10 il regolamento è quello indicato');

select results_eq(
  $$select utente_id, ruolo::text from public.partecipazione
    where lega_id = current_setting('test.lega')::uuid$$,
  $$values ('15111111-1111-1111-1111-111111111111'::uuid, 'presidente')$$,
  'TC_2.1_10 chi crea la lega è Presidente e unico partecipante');

select results_eq(
  $$select nome_utente::text from public.classifica_di_lega
    where lega_id = current_setting('test.lega')::uuid$$,
  $$values ('tc21_mario')$$,
  'la pagina della lega può leggere il nome dell’unico partecipante');

-- ---------------------------------------------------------------
-- Regolamento scelto, ai limiti e predefinito
-- ---------------------------------------------------------------
select lives_ok(
  $$select set_config('test.scelta', public.crea_lega('Lega Scelta',
      (select id from public.girone where nome = 'Girone G'), 4.5, -1, 7.5)::text, true)$$,
  'si crea una lega con valori diversi dai predefiniti');

select results_eq(
  $$select bonus_gol, malus_ammonizione, bonus_pronostico_esatto from public.regolamento
    where lega_id = current_setting('test.scelta')::uuid$$,
  $$values (4.5, -1.0, 7.5)$$,
  'il regolamento salvato ha esattamente i valori scelti');

select lives_ok(
  $$select set_config('test.default', public.crea_lega('Lega Predefinita',
      (select id from public.girone where nome = 'Girone G'))::text, true)$$,
  'si crea una lega senza indicare il regolamento');

select results_eq(
  $$select bonus_gol, malus_ammonizione, bonus_pronostico_esatto from public.regolamento
    where lega_id = current_setting('test.default')::uuid$$,
  $$values (3.0, -0.5, 5.0)$$,
  'senza regolamento valgono i predefiniti');

select lives_ok(
  $$select public.crea_lega('Lega Minimi',
      (select id from public.girone where nome = 'Girone G'), 0.5, -5, 0.5)$$,
  'i valori minimi sono accettati');

select lives_ok(
  $$select public.crea_lega('Lega Massimi',
      (select id from public.girone where nome = 'Girone G'), 6, 0, 10)$$,
  'i valori massimi sono accettati');

-- ---------------------------------------------------------------
-- TC_2.1_3-8: valori fuori limite o non multipli di 0,5
-- ---------------------------------------------------------------
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 7, -0.5, 5)$$,
  '23514', null, 'TC_2.1_3 bonus gol 7 rifiutato');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 2.3, -0.5, 5)$$,
  '23514', null, 'TC_2.1_4 bonus gol 2,3 rifiutato');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 3, -6, 5)$$,
  '23514', null, 'TC_2.1_5 malus -6 rifiutato');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 3, -1.2, 5)$$,
  '23514', null, 'TC_2.1_6 malus -1,2 rifiutato');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 3, -0.5, 12)$$,
  '23514', null, 'TC_2.1_7 pronostico 12 rifiutato');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', (select id from public.girone where nome = 'Girone G'), 3, -0.5, 4.3)$$,
  '23514', null, 'TC_2.1_8 pronostico 4,3 rifiutato');

-- ---------------------------------------------------------------
-- Girone
-- ---------------------------------------------------------------
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', null::smallint)$$,
  '23502', null, 'TC_2.1_9 senza girone la lega non si salva');
select throws_ok(
  $$select public.crea_lega('Lega Rifiutata', 32000::smallint)$$,
  '23503', null, 'un girone che non esiste è rifiutato');

select is(
  (select count(*) from public.lega where nome = 'Lega Rifiutata'), 0::bigint,
  'nessuna lega rifiutata è rimasta salvata a metà');
select is(
  (select count(*) from public.partecipazione
   where utente_id = '15111111-1111-1111-1111-111111111111'), 5::bigint,
  'mario partecipa solo alle cinque leghe create davvero');

-- come un utente estraneo
set local request.jwt.claims = '{"sub": "15222222-2222-2222-2222-222222222222"}';

select is(
  (select count(*) from public.partecipazione
   where lega_id = current_setting('test.lega')::uuid), 0::bigint,
  'un estraneo non vede chi partecipa alla nuova lega');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok(
  $$select public.crea_lega('Lega Anonima', 1::smallint)$$,
  '42501', null, 'chi non è autenticato non crea leghe');

-- come sistema
reset role;
select is(
  (select count(*) from public.lega where nome = 'Lega Anonima'), 0::bigint,
  'la lega del non autenticato non esiste');

select * from finish();
rollback;
