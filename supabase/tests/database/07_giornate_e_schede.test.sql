-- Giornate, selezione delle partite, schede e schieramento
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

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

insert into public.calciatore (nome, cognome, ruolo, squadra_id) values
  ('Mario', 'Bianchitest', 'attaccante', (select id from public.squadra where nome = 'Test Avellino')),
  ('Luca', 'Verditest', 'difensore', (select id from public.squadra where nome = 'Test Nocerina')),
  ('Paolo', 'Neritest', 'portiere', (select id from public.squadra where nome = 'Test Sorrento'));
insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id) values
  (5, now() + interval '1 day', (select id from public.squadra where nome = 'Test Avellino'), (select id from public.squadra where nome = 'Test Nocerina')),
  (5, now() + interval '1 day', (select id from public.squadra where nome = 'Test Sorrento'), (select id from public.squadra where nome = 'Test Latina'));

-- La registrazione passa nome utente e squadra del cuore, come fa l'app
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'presidente@test.it', 'test_presidente'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'allenatore@test.it', 'test_allenatore'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'estraneo@test.it', 'test_estraneo')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';

-- Lega Test: Presidente test_presidente, fanta-allenatore test_allenatore
insert into public.lega (id, nome, girone_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lega Test', (select id from public.girone where nome = 'Girone Test'));
insert into public.regolamento (lega_id) values ('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'presidente');
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore');
-- Lega Altra: Presidente test_estraneo
insert into public.lega (id, nome, girone_id) values ('aaaaaaaa-0000-0000-0000-000000000002', 'Lega Altra', (select id from public.girone where nome = 'Girone Test'));
insert into public.regolamento (lega_id) values ('aaaaaaaa-0000-0000-0000-000000000002');
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-0000-0000-0000-000000000002', 'presidente');

-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select lives_ok($$insert into public.giornata_di_lega (id, lega_id, numero) values ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 5)$$,
  'il Presidente crea la giornata');

select throws_ok($$insert into public.giornata_di_lega (lega_id, numero) values ('aaaaaaaa-0000-0000-0000-000000000001', 5)$$,
  '23505', null, 'NON esiste due volte la stessa giornata nella lega');

select lives_ok($$insert into public.selezione (giornata_id, partita_id) values ('bbbbbbbb-0000-0000-0000-000000000001', (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino')))$$,
  'il Presidente seleziona una partita per la giornata');

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select throws_ok($$insert into public.giornata_di_lega (lega_id, numero) values ('aaaaaaaa-0000-0000-0000-000000000001', 6)$$,
  '42501', null, 'il fanta-allenatore NON crea giornate');

select throws_ok($$insert into public.selezione (giornata_id, partita_id) values ('bbbbbbbb-0000-0000-0000-000000000001', (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Sorrento')))$$,
  '42501', null, 'il fanta-allenatore NON seleziona partite');

select is((select count(*) from public.selezione), 1::bigint,
  'il fanta-allenatore vede le partite selezionate');

select throws_ok(
  $$insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
    select 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', p.id, (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino')) from public.partecipazione p where p.utente_id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'il fanta-allenatore NON crea schede (le genera il sistema)');

-- come sistema (postgres, senza RLS)
reset role;

select lives_ok(
  $$insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
    select g.lega_id, g.id, p.id, s.partita_id
    from public.giornata_di_lega g
    join public.selezione s on s.giornata_id = g.id
    join public.partecipazione p on p.lega_id = g.lega_id
    where g.id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  'il sistema genera le schede');

select is((select count(*) from public.scheda_di_giornata where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 2::bigint,
  'una scheda per partecipante sulla partita selezionata');

select throws_ok(
  $$insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
    select 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', p.id, (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Sorrento')) from public.partecipazione p where p.utente_id = '11111111-1111-1111-1111-111111111111'$$,
  '23503', null, 'NON si crea una scheda per una partita non selezionata');

select throws_ok(
  $$insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
    select 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', p.id, (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino')) from public.partecipazione p where p.utente_id = '33333333-3333-3333-3333-333333333333'$$,
  '23503', null, 'NON si crea una scheda con il partecipante di un''altra lega');

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is((select count(*) from public.scheda_di_giornata), 1::bigint,
  'il fanta-allenatore vede solo la sua scheda');

select throws_ok($$update public.scheda_di_giornata set stato = 'salvata'$$,
  '23514', null, 'NON si salva una scheda senza pronostico');

select lives_ok(
  $$update public.scheda_di_giornata set stato = 'salvata', gol_casa_pronostico = 2, gol_ospite_pronostico = 1, data_salvataggio = now()$$,
  'il fanta-allenatore salva il pronostico');

select throws_ok($$update public.scheda_di_giornata set punteggio = 50$$,
  '42501', null, 'il fanta-allenatore NON si scrive il punteggio');

select throws_ok($$update public.scheda_di_giornata set gol_casa_pronostico = 21$$,
  '23514', null, 'NON si pronosticano più di 20 gol');

select lives_ok($$insert into public.schieramento (scheda_id, calciatore_id) values ((select s.id from public.scheda_di_giornata s join public.partecipazione p on p.id = s.partecipazione_id where p.utente_id = '22222222-2222-2222-2222-222222222222'), (select id from public.calciatore where cognome = 'Bianchitest'))$$,
  'il fanta-allenatore schiera un calciatore nella sua scheda');

select throws_ok($$insert into public.schieramento (scheda_id, calciatore_id) values ((select s.id from public.scheda_di_giornata s join public.partecipazione p on p.id = s.partecipazione_id where p.utente_id = '11111111-1111-1111-1111-111111111111'), (select id from public.calciatore where cognome = 'Bianchitest'))$$,
  '42501', null, 'il fanta-allenatore NON schiera nella scheda di un altro');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.giornata_di_lega where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint,
  'un estraneo NON vede le giornate della lega');
select is((select count(*) from public.scheda_di_giornata), 0::bigint, 'un estraneo NON vede le schede');
select is((select count(*) from public.schieramento), 0::bigint, 'un estraneo NON vede i calciatori schierati');

-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select is((select count(*) from public.scheda_di_giornata), 2::bigint, 'il Presidente vede tutte le schede della lega');
select is((select count(*) from public.schieramento), 1::bigint, 'il Presidente vede i calciatori schierati');

-- come sistema (postgres, senza RLS)
reset role;
update public.scheda_di_giornata set stato = 'chiusa' where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select throws_ok($$insert into public.schieramento (scheda_id, calciatore_id) values ((select s.id from public.scheda_di_giornata s join public.partecipazione p on p.id = s.partecipazione_id where p.utente_id = '22222222-2222-2222-2222-222222222222'), (select id from public.calciatore where cognome = 'Verditest'))$$,
  '42501', null, 'NON si schiera in una scheda chiusa');

select lives_ok($$delete from public.schieramento$$,
  'togliere calciatori da una scheda chiusa non tocca righe (vedi sotto)');

select is((select count(*) from public.schieramento), 1::bigint, 'il calciatore resta schierato');

select is((select count(*) from public.scheda_di_giornata), 1::bigint,
  'a giornata non conclusa il fanta-allenatore NON vede le schede degli altri');

-- come sistema (postgres, senza RLS)
reset role;
update public.giornata_di_lega set stato = 'conclusa' where id = 'bbbbbbbb-0000-0000-0000-000000000001';

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is((select count(*) from public.scheda_di_giornata), 2::bigint,
  'a giornata conclusa i partecipanti vedono tutte le schede');

-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select lives_ok($$delete from public.selezione where giornata_id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  'il Presidente toglie la partita dalla giornata');

-- come sistema (postgres, senza RLS)
reset role;

select is((select count(*) from public.scheda_di_giornata where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint,
  'togliendo la partita spariscono le sue schede');

select is((select count(*) from public.schieramento s where s.calciatore_id = (select id from public.calciatore where cognome = 'Bianchitest')), 0::bigint,
  'e con le schede spariscono i calciatori schierati');

select * from finish();
rollback;
