-- Partecipazione, punteggi e classifica
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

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

-- Lega Test: Presidente test_presidente
insert into public.lega (id, nome, girone_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lega Test', (select id from public.girone where nome = 'Girone Test'));
insert into public.regolamento (lega_id) values ('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'presidente');

-- come il Presidente
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select lives_ok(
  $$insert into public.partecipazione (utente_id, lega_id, ruolo) values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore')$$,
  'il Presidente aggiunge un fanta-allenatore');

select throws_ok(
  $$insert into public.partecipazione (utente_id, lega_id, ruolo) values ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-0000-0000-0000-000000000001', 'presidente')$$,
  '42501', null, 'il Presidente NON aggiunge un secondo Presidente');

-- i punti si cambiano solo con modifica_punti (US_FD_27, test 18): l'update
-- diretto della colonna non è più permesso, nemmeno al Presidente
select throws_ok($$update public.partecipazione set punteggio_totale = 12.5 where utente_id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'il Presidente NON assegna i punti con un update diretto');

select throws_ok($$update public.partecipazione set punteggio_totale = 12.3 where utente_id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'NON si assegnano punti con un update diretto, nemmeno non multipli di 0,5');

select lives_ok($$delete from public.partecipazione where ruolo = 'presidente'$$,
  'la rimozione del Presidente non tocca righe (vedi sotto)');

select is((select count(*) from public.partecipazione where ruolo = 'presidente'), 1::bigint,
  'il Presidente NON rimuove sé stesso');

-- il dato si prepara come proprietario: i punti di test_allenatore sono 12,5
reset role;
update public.partecipazione set punteggio_totale = 12.5
where utente_id = '22222222-2222-2222-2222-222222222222';

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select throws_ok($$update public.partecipazione set punteggio_totale = 999 where utente_id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'il fanta-allenatore NON si dà i punti da solo');

select lives_ok($$update public.partecipazione set nome_squadra = 'Lupi FC' where utente_id = '22222222-2222-2222-2222-222222222222'$$,
  'il fanta-allenatore cambia il nome della sua squadra');

select lives_ok($$delete from public.partecipazione where utente_id = '11111111-1111-1111-1111-111111111111'$$,
  'la rimozione del Presidente da parte del fanta-allenatore non tocca righe (vedi sotto)');

select is((select count(*) from public.classifica_di_lega where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 2::bigint,
  'il fanta-allenatore vede la classifica con 2 partecipanti');

select is((select nome_utente::text from public.classifica_di_lega where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001' and posizione = 1), 'test_allenatore',
  'in classifica è primo chi ha più punti');

select is((select nome_squadra::text from public.classifica_di_lega where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001' and posizione = 1), 'Lupi FC',
  'la classifica mostra il nome della squadra');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.classifica_di_lega), 0::bigint, 'un estraneo NON vede la classifica');

select throws_ok(
  $$insert into public.partecipazione (utente_id, lega_id, ruolo) values ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore')$$,
  '42501', null, 'un estraneo NON entra da solo nella lega');

select lives_ok($$update public.partecipazione set nome_squadra = 'Squadra estranea'$$,
  'la modifica delle partecipazioni altrui non tocca righe (vedi sotto)');

-- come sistema (postgres, senza RLS)
reset role;

select is((select count(*) from public.partecipazione where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 2::bigint,
  'nella lega ci sono ancora Presidente e fanta-allenatore');

select is((select nome_squadra::text from public.partecipazione where utente_id = '22222222-2222-2222-2222-222222222222'), 'Lupi FC',
  'il nome della squadra non è stato cambiato da un estraneo');

select throws_ok(
  $$insert into public.partecipazione (utente_id, lega_id, ruolo) values ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-0000-0000-0000-000000000001', 'presidente')$$,
  '23505', null, 'nemmeno il sistema mette due Presidenti nella stessa lega');

select * from finish();
rollback;
