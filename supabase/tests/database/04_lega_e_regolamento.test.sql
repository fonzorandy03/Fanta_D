-- Creazione della lega (crea_lega) e regolamento
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Test');
insert into public.squadra (nome, citta, girone_id)
select s.nome, s.citta, g.id
from public.girone g
cross join (values ('Test Avellino', 'Avellino'), ('Test Nocerina', 'Nocera Inferiore'),
                   ('Test Sorrento', 'Sorrento'), ('Test Latina', 'Latina')) as s (nome, citta)
where g.nome = 'Girone Test';

-- La registrazione passa nome utente e squadra del cuore, come fa l'app
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'presidente@test.it', 'test_presidente'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'allenatore@test.it', 'test_allenatore'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'estraneo@test.it', 'test_estraneo')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';


-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select lives_ok($$select public.crea_lega('Lega dell''Irpinia', (select id from public.girone where nome = 'Girone Test'), 3, -0.5, 5)$$,
  'il Presidente crea una lega con il suo regolamento');

select is((select r.bonus_pronostico_esatto from public.regolamento r join public.lega l on l.id = r.lega_id
           where l.nome = 'Lega dell''Irpinia'), 5.0,
  'il bonus pronostico esatto scelto è salvato');

select is((select ruolo from public.partecipazione p join public.lega l on l.id = p.lega_id
           where l.nome = 'Lega dell''Irpinia' and p.utente_id = '11111111-1111-1111-1111-111111111111'), 'presidente',
  'chi crea la lega ne diventa il Presidente');

select throws_ok($$select public.crea_lega('Lega Due', (select id from public.girone where nome = 'Girone Test'), 3, -0.5, 12)$$,
  '23514', null, 'NON si accetta un bonus pronostico oltre 10');
select throws_ok($$select public.crea_lega('Lega Due', (select id from public.girone where nome = 'Girone Test'), 3, -0.5, 4.3)$$,
  '23514', null, 'NON si accetta un bonus pronostico che non è multiplo di 0,5');
select throws_ok($$select public.crea_lega('Lega Due', (select id from public.girone where nome = 'Girone Test'), 6.5, -0.5, 5)$$,
  '23514', null, 'NON si accetta un bonus gol oltre 6');
select throws_ok($$select public.crea_lega('Lega Due', (select id from public.girone where nome = 'Girone Test'), 3, 0.5, 5)$$,
  '23514', null, 'NON si accetta un malus ammonizione positivo');
select throws_ok($$select public.crea_lega('Lega #1 @Solofra', (select id from public.girone where nome = 'Girone Test'))$$,
  '23514', null, 'NON si accetta un nome lega con caratteri non ammessi');
select throws_ok($$select public.crea_lega('AB', (select id from public.girone where nome = 'Girone Test'))$$,
  '23514', null, 'NON si accetta un nome lega troppo corto');

select is((select count(*) from public.lega), 1::bigint,
  'una creazione fallita non lascia leghe a metà');

select lives_ok(
  $$update public.regolamento set bonus_gol = 4
    where lega_id = (select id from public.lega where nome = 'Lega dell''Irpinia')$$,
  'il Presidente modifica il regolamento');

select throws_ok(
  $$insert into public.lega (nome, girone_id) values ('Lega Diretta', (select id from public.girone where nome = 'Girone Test'))$$,
  '42501', null, 'NON si crea una lega senza crea_lega');

-- come sistema (postgres, senza RLS)
reset role;
insert into public.partecipazione (utente_id, lega_id, ruolo)
select '22222222-2222-2222-2222-222222222222', id, 'fanta_allenatore' from public.lega where nome = 'Lega dell''Irpinia';

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is((select count(*) from public.lega), 1::bigint,
  'il fanta-allenatore vede la sua lega');

select lives_ok($$update public.regolamento set bonus_gol = 1$$,
  'la modifica del regolamento da parte del fanta-allenatore non tocca righe (vedi sotto)');

select lives_ok($$update public.lega set nome = 'Rinominata'$$,
  'la modifica della lega da parte del fanta-allenatore non tocca righe (vedi sotto)');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.lega), 0::bigint, 'un estraneo NON vede la lega');
select is((select count(*) from public.regolamento), 0::bigint, 'un estraneo NON vede il regolamento');
select is((select count(*) from public.partecipazione), 0::bigint, 'un estraneo NON vede i partecipanti');
select is((select count(*) from public.classifica_di_lega), 0::bigint, 'un estraneo NON vede la classifica');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok($$select public.crea_lega('Lega Anonima', (select id from public.girone where nome = 'Girone Test'))$$,
  '42501', null, 'chi non è autenticato NON crea leghe');

-- come sistema (postgres, senza RLS)
reset role;

select is((select r.bonus_gol from public.regolamento r join public.lega l on l.id = r.lega_id
           where l.nome = 'Lega dell''Irpinia'), 4.0,
  'il regolamento ha il valore del Presidente, non quello del fanta-allenatore');

select is((select count(*) from public.lega where nome = 'Rinominata'), 0::bigint,
  'la lega non è stata rinominata dal fanta-allenatore');

select lives_ok($$delete from auth.users where id = '22222222-2222-2222-2222-222222222222'$$, 'si elimina l''account del fanta-allenatore');

select is((select count(*) from public.partecipazione where utente_id = '22222222-2222-2222-2222-222222222222'), 0::bigint,
  'eliminando l''account spariscono anche le sue partecipazioni');

select * from finish();
rollback;
