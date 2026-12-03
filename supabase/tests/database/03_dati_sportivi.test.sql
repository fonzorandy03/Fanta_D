-- Dati sportivi: gironi, squadre, calciatori, partite e prestazioni
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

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
  ('44444444-4444-4444-4444-444444444444'::uuid, 'admin@test.it', 'test_admin')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';
update public.utente set tipo_account = 'amministratore' where id = '44444444-4444-4444-4444-444444444444';


select throws_ok(
  $$insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id)
    values (6, now(), (select id from public.squadra where nome = 'Test Avellino'), (select id from public.squadra where nome = 'Test Avellino'))$$,
  '23514', null, 'NON esiste una partita di una squadra contro sé stessa');

select throws_ok(
  $$insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni)
    values ((select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino')), (select id from public.calciatore where cognome = 'Bianchitest'), 0, 3)$$,
  '23514', null, 'NON si registrano 3 ammonizioni');

select throws_ok(
  $$insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato)
    values (7, now(), (select id from public.squadra where nome = 'Test Avellino'), (select id from public.squadra where nome = 'Test Latina'), 'conclusa')$$,
  '23514', null, 'NON si chiude una partita senza risultato');

-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select is((select count(*) from public.squadra where nome like 'Test %'), 4::bigint,
  'un utente autenticato legge le squadre');

select is((select count(*) from public.partita where id = (select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino'))), 1::bigint,
  'un utente autenticato legge le partite');

select throws_ok($$insert into public.girone (nome) values ('Girone Z')$$,
  '42501', null, 'un utente NON aggiunge gironi');

select throws_ok(
  $$insert into public.calciatore (nome, cognome, ruolo, squadra_id) values ('Ugo', 'Test', 'portiere', (select id from public.squadra where nome = 'Test Latina'))$$,
  '42501', null, 'un utente NON aggiunge calciatori');

select lives_ok($$update public.squadra set nome = 'Squadra rubata' where nome = 'Test Latina'$$,
  'la modifica di una squadra da parte di un utente non tocca righe (vedi sotto)');

-- come l'amministratore
set local role authenticated;
set local request.jwt.claims = '{"sub": "44444444-4444-4444-4444-444444444444"}';

select lives_ok($$insert into public.girone (nome) values ('Girone Test 2')$$,
  'l''amministratore aggiunge gironi');

select lives_ok(
  $$insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni)
    values ((select id from public.partita where squadra_casa_id = (select id from public.squadra where nome = 'Test Avellino')), (select id from public.calciatore where cognome = 'Bianchitest'), 2, 1)$$,
  'l''amministratore registra le prestazioni');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok($$select count(*) from public.squadra$$,
  '42501', null, 'chi non è autenticato NON legge le squadre');

-- come sistema (postgres, senza RLS)
reset role;

select is((select count(*) from public.squadra where nome = 'Test Latina'), 1::bigint,
  'la squadra non è stata rinominata dall''utente');

select * from finish();
rollback;
