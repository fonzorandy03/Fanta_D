-- Registrazione, profilo ed eliminazione dell'account
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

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

-- Profili di prova con una squadra del cuore già impostata.
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'presidente@test.it', 'test_presidente'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'allenatore@test.it', 'test_allenatore'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'estraneo@test.it', 'test_estraneo'),
  ('44444444-4444-4444-4444-444444444444'::uuid, 'admin@test.it', 'test_admin')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';
update public.utente set tipo_account = 'amministratore' where id = '44444444-4444-4444-4444-444444444444';


-- ---------------------------------------------------------------
-- Registrazione
-- ---------------------------------------------------------------
select is((select count(*) from public.utente where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444')), 4::bigint,
  'la registrazione crea il profilo in utente');

select is((select squadra_cuore_id from public.utente where id = '11111111-1111-1111-1111-111111111111'), (select id from public.squadra where nome = 'Test Avellino'),
  'la squadra del cuore scelta alla registrazione viene salvata');

select lives_ok(
  $$insert into auth.users (id, email, raw_user_meta_data)
    values ('02500000-0000-4000-8000-000000000001', 'senza.squadra@example.test', '{"nome_utente": "senza_squadra"}')$$,
  'al primo passo si registra un account senza squadra del cuore');

select ok(exists (
    select 1 from public.utente
    where id = '02500000-0000-4000-8000-000000000001' and squadra_cuore_id is null),
  'il profilo viene creato e la squadra del cuore resta da scegliere');

select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), 'altro@test.it', jsonb_build_object('nome_utente', 'TEST_PRESIDENTE', 'squadra_cuore_id', (select id from public.squadra where nome = 'Test Avellino')))$$,
  '23505', null, 'NON si usa un nome utente già preso, nemmeno con maiuscole diverse');

select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), 'spazi@test.it', jsonb_build_object('nome_utente', 'mario rossi!', 'squadra_cuore_id', (select id from public.squadra where nome = 'Test Avellino')))$$,
  '23514', null, 'NON si usa un nome utente con caratteri non ammessi');

-- ---------------------------------------------------------------
-- Profilo
-- ---------------------------------------------------------------
-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select is((select count(*) from public.utente), 1::bigint,
  'un utente vede solo il proprio profilo');

select lives_ok(
  $$update public.utente set nome_utente = 'test_presidente2', squadra_cuore_id = (select id from public.squadra where nome = 'Test Sorrento') where id = '11111111-1111-1111-1111-111111111111'$$,
  'un utente modifica nome utente e squadra del cuore');

select is((select squadra_cuore_id from public.utente where id = '11111111-1111-1111-1111-111111111111'), (select id from public.squadra where nome = 'Test Sorrento'),
  'la nuova squadra del cuore è salvata');

select throws_ok($$update public.utente set tipo_account = 'amministratore' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'un utente NON può diventare amministratore');

select throws_ok($$update public.utente set email = 'nuova@test.it' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'un utente NON cambia l''email dal profilo (si cambia da Auth)');

select lives_ok($$update public.utente set nome_utente = 'rubato' where id = '33333333-3333-3333-3333-333333333333'$$,
  'la modifica del profilo di un altro non dà errore ma non tocca righe (vedi sotto)');

select throws_ok($$delete from public.utente where id = '33333333-3333-3333-3333-333333333333'$$,
  '42501', null, 'un utente NON cancella profili dalla tabella utente');

-- come l'amministratore
set local role authenticated;
set local request.jwt.claims = '{"sub": "44444444-4444-4444-4444-444444444444"}';

select is((select count(*) from public.utente where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444')), 4::bigint,
  'l''amministratore vede tutti i profili');

select throws_ok($$delete from public.utente where id = '33333333-3333-3333-3333-333333333333'$$,
  '42501', null, 'nemmeno l''amministratore cancella dalla tabella utente: si elimina l''account da Auth');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok($$select count(*) from public.utente$$,
  '42501', null, 'chi non è autenticato NON legge i profili');

-- come sistema (postgres, senza RLS)
reset role;

select is((select nome_utente::text from public.utente where id = '33333333-3333-3333-3333-333333333333'), 'test_estraneo',
  'il profilo dell''altro utente non è cambiato');

-- ---------------------------------------------------------------
-- Eliminazione dell'account (FD-RF-16): la Edge Function chiama
-- auth.admin.deleteUser, che cancella la riga in auth.users
-- ---------------------------------------------------------------
select lives_ok($$delete from auth.users where id = '33333333-3333-3333-3333-333333333333'$$,
  'l''account si elimina da auth.users');

select is((select count(*) from public.utente where id = '33333333-3333-3333-3333-333333333333'), 0::bigint,
  'eliminando l''account sparisce anche il profilo');

select * from finish();
rollback;
