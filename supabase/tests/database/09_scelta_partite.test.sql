-- Scelta delle partite di giornata (US_FD_37, UC-FD-03)
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(39);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Scelta'), ('Girone Altrove'), ('Girone Vuoto');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from (values ('Scelta Uno', 'Girone Scelta'), ('Scelta Due', 'Girone Scelta'),
             ('Scelta Tre', 'Girone Scelta'), ('Scelta Quattro', 'Girone Scelta'),
             ('Scelta Cinque', 'Girone Scelta'), ('Scelta Sei', 'Girone Scelta'),
             ('Altrove Uno', 'Girone Altrove'), ('Altrove Due', 'Girone Altrove')) as s (nome, girone)
join public.girone g on g.nome = s.girone;

-- Giornata 1 conclusa, 2 con un anticipo già giocato, 3 corrente, 4 più avanti
insert into public.partita (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato, gol_casa, gol_ospite)
overriding system value
select m.id, m.numero, now() + m.quando, casa.id, ospite.id, m.stato, m.gol, m.gol
from (values
  (9001, 1, interval '-14 days', 'Scelta Uno',    'Scelta Due',     'conclusa',    1),
  (9002, 2, interval '-1 hour',  'Scelta Uno',    'Scelta Tre',     'programmata', null::int),
  (9003, 2, interval '1 day',    'Scelta Due',    'Scelta Quattro', 'programmata', null),
  (9004, 3, interval '7 days',   'Scelta Uno',    'Scelta Quattro', 'programmata', null),
  (9005, 3, interval '8 days',   'Scelta Due',    'Scelta Cinque',  'programmata', null),
  (9006, 3, interval '8 days',   'Scelta Tre',    'Scelta Sei',     'programmata', null),
  (9007, 4, interval '14 days',  'Scelta Uno',    'Scelta Cinque',  'programmata', null),
  (9008, 3, interval '7 days',   'Altrove Uno',   'Altrove Due',    'programmata', null)
) as m (id, numero, quando, casa, ospite, stato, gol)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('c1111111-1111-1111-1111-111111111111'::uuid, 'pres.scelta@test.it', 'scelta_pres'),
  ('c2222222-2222-2222-2222-222222222222'::uuid, 'all.scelta@test.it', 'scelta_allen'),
  ('c3333333-3333-3333-3333-333333333333'::uuid, 'est.scelta@test.it', 'scelta_estr')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Scelta Uno';

insert into public.lega (id, nome, girone_id)
select l.id, l.nome, g.id
from (values ('cccccccc-0000-0000-0000-000000000001'::uuid, 'Lega Scelta', 'Girone Scelta'),
             ('cccccccc-0000-0000-0000-000000000002'::uuid, 'Lega Vuota', 'Girone Vuoto')) as l (id, nome, girone)
join public.girone g on g.nome = l.girone;
insert into public.partecipazione (utente_id, lega_id, ruolo) values
  ('c1111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000001', 'presidente'),
  ('c2222222-2222-2222-2222-222222222222', 'cccccccc-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('c1111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000002', 'presidente');

-- ---------------------------------------------------------------
-- come il Presidente: lettura della giornata corrente
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "c1111111-1111-1111-1111-111111111111"}';

select is(
  public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') ->> 'numero_giornata', '3',
  'la giornata corrente salta quelle iniziate, anche solo per un anticipo');

select is(
  public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') ->> 'girone', 'Girone Scelta',
  'restituisce il nome del girone della lega');

select is(
  (select array_agg((p ->> 'id')::int order by (p ->> 'id')::int)
   from jsonb_array_elements(public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') -> 'partite') p),
  array[9004, 9005, 9006],
  'elenca solo le partite del girone e della giornata corrente');

select ok(
  not (public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') -> 'partite') @> '[{"selezionata": true}]',
  'all''inizio nessuna partita è selezionata');

select ok(
  public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000002') -> 'numero_giornata' = 'null'::jsonb,
  'senza calendario non c''è una giornata corrente (2.a)');

-- ---------------------------------------------------------------
-- Controlli del salvataggio (passo 4)
-- ---------------------------------------------------------------
select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{}')$$,
  'P0001', 'Seleziona almeno una partita prima di salvare', 'NON si salva senza partite (4.a)');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, null)$$,
  'P0001', 'Seleziona almeno una partita prima di salvare', 'NON si salva con l''elenco assente');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 2, '{9003}')$$,
  'P0001', 'La giornata è già iniziata: le partite non possono più essere modificate',
  'NON si salva una giornata iniziata (4.b)');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 4, '{9007}')$$,
  'P0001', 'Le partite scelte non appartengono al girone della lega o alla giornata corrente',
  'NON si salva una giornata futura che non è la corrente');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9007}')$$,
  'P0001', 'Le partite scelte non appartengono al girone della lega o alla giornata corrente',
  'NON si sceglie una partita di un''altra giornata');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9008}')$$,
  'P0001', 'Le partite scelte non appartengono al girone della lega o alla giornata corrente',
  'NON si sceglie una partita di un altro girone');

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9004, 9008}')$$,
  'P0001', 'Le partite scelte non appartengono al girone della lega o alla giornata corrente',
  'basta una partita errata per rifiutare tutto');

select is(
  (select count(*) from public.giornata_di_lega where lega_id = 'cccccccc-0000-0000-0000-000000000001'), 0::bigint,
  'dopo i rifiuti non è stato salvato niente');

-- ---------------------------------------------------------------
-- Salvataggio (passo 5)
-- ---------------------------------------------------------------
select lives_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9004, 9005, 9005}')$$,
  'il Presidente salva due partite (i doppioni non contano)');

select is(
  (select stato from public.giornata_di_lega where lega_id = 'cccccccc-0000-0000-0000-000000000001' and numero = 3),
  'aperta', 'la giornata di lega viene creata aperta');

select is(
  (select array_agg(s.partita_id order by s.partita_id) from public.selezione s
   join public.giornata_di_lega g on g.id = s.giornata_id
   where g.lega_id = 'cccccccc-0000-0000-0000-000000000001'),
  array[9004, 9005], 'la selezione contiene le partite scelte');

select is(
  (select count(*) from public.scheda_di_giornata
   where lega_id = 'cccccccc-0000-0000-0000-000000000001' and stato = 'da_compilare'), 4::bigint,
  'una scheda da compilare per partecipante e partita, Presidente compreso');

select is(
  (select array_agg((p ->> 'id')::int order by (p ->> 'id')::int)
   from jsonb_array_elements(public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') -> 'partite') p
   where (p ->> 'selezionata')::boolean),
  array[9004, 9005], 'riaprendo l''elenco le partite salvate risultano selezionate (1.c)');

-- una scheda del fanta-allenatore è compilata e deve sopravvivere alle modifiche
-- (come sistema: dall'app le schede si salvano solo con salva_scheda)
reset role;
update public.scheda_di_giornata
set stato = 'salvata', gol_casa_pronostico = 2, gol_ospite_pronostico = 1, data_salvataggio = now()
where partita_id = 9004
  and partecipazione_id in (select id from public.partecipazione where utente_id = 'c2222222-2222-2222-2222-222222222222');
set local role authenticated;
set local request.jwt.claims = '{"sub": "c1111111-1111-1111-1111-111111111111"}';

select lives_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9004, 9006}')$$,
  'il Presidente modifica la scelta: toglie 9005 e aggiunge 9006');

select is(
  (select array_agg(s.partita_id order by s.partita_id) from public.selezione s
   join public.giornata_di_lega g on g.id = s.giornata_id
   where g.lega_id = 'cccccccc-0000-0000-0000-000000000001'),
  array[9004, 9006], 'la selezione è allineata');

select is(
  (select count(*) from public.scheda_di_giornata where partita_id = 9005), 0::bigint,
  'le schede della partita tolta si cancellano');

select is(
  (select count(*) from public.scheda_di_giornata where partita_id = 9006), 2::bigint,
  'si creano le schede della partita aggiunta');

select is(
  (select count(*) from public.scheda_di_giornata
   where partita_id = 9004 and stato = 'salvata' and gol_casa_pronostico = 2), 1::bigint,
  'il pronostico di una partita che resta non si perde');

select is(
  (select count(*) from public.giornata_di_lega where lega_id = 'cccccccc-0000-0000-0000-000000000001'), 1::bigint,
  'salvando di nuovo la giornata non si duplica');

-- ---------------------------------------------------------------
-- Scrittura diretta rifiutata
-- ---------------------------------------------------------------
select throws_ok(
  $$insert into public.giornata_di_lega (lega_id, numero) values ('cccccccc-0000-0000-0000-000000000001', 4)$$,
  '42501', null, 'il Presidente NON crea giornate direttamente');

select throws_ok(
  $$insert into public.selezione (giornata_id, partita_id)
    select id, 9005 from public.giornata_di_lega where lega_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  '42501', null, 'il Presidente NON seleziona partite direttamente');

delete from public.selezione;
delete from public.giornata_di_lega;
update public.giornata_di_lega set stato = 'conclusa';

select is(
  (select count(*) from public.scheda_di_giornata where lega_id = 'cccccccc-0000-0000-0000-000000000001'), 4::bigint,
  'cancellare direttamente non tocca giornate, selezione e schede');

select is(
  (select stato from public.giornata_di_lega where lega_id = 'cccccccc-0000-0000-0000-000000000001'),
  'aperta', 'il Presidente NON cambia lo stato direttamente');

select throws_ok(
  $$select public.numero_giornata_corrente('cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'le funzioni interne non si chiamano dall''app');

-- ---------------------------------------------------------------
-- Chi non è Presidente
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "c2222222-2222-2222-2222-222222222222"}';

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9005}')$$,
  '42501', 'Solo il Presidente di Lega può scegliere le partite di giornata',
  'il fanta-allenatore NON salva partite');

select throws_ok(
  $$select public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001')$$,
  '42501', 'Solo il Presidente di Lega può scegliere le partite di giornata',
  'il fanta-allenatore NON apre l''elenco');

set local request.jwt.claims = '{"sub": "c3333333-3333-3333-3333-333333333333"}';

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9005}')$$,
  '42501', 'Solo il Presidente di Lega può scegliere le partite di giornata',
  'un estraneo NON salva partite');

select throws_ok(
  $$select public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'un estraneo NON apre l''elenco');

set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9005}')$$,
  '42501', null, 'chi non è autenticato NON salva partite');

select throws_ok(
  $$select public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'chi non è autenticato NON apre l''elenco');

-- ---------------------------------------------------------------
-- La giornata inizia
-- ---------------------------------------------------------------
reset role;
update public.partita set stato = 'in_corso' where id = 9006;
set local role authenticated;
set local request.jwt.claims = '{"sub": "c1111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 3, '{9004}')$$,
  'P0001', 'La giornata è già iniziata: le partite non possono più essere modificate',
  'NON si modifica la scelta a giornata iniziata');

select is(
  public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') ->> 'numero_giornata', '4',
  'iniziata la giornata 3, la corrente è la 4');

reset role;
insert into public.giornata_di_lega (lega_id, numero, stato)
values ('cccccccc-0000-0000-0000-000000000001', 4, 'calcolata');
set local role authenticated;
set local request.jwt.claims = '{"sub": "c1111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.salva_partite_giornata('cccccccc-0000-0000-0000-000000000001', 4, '{9007}')$$,
  'P0001', 'La giornata è già iniziata: le partite non possono più essere modificate',
  'NON si modifica una giornata di lega non più aperta');

select ok(
  public.partite_giornata_corrente('cccccccc-0000-0000-0000-000000000001') -> 'numero_giornata' = 'null'::jsonb,
  'finite le giornate da giocare, il calendario non è disponibile');

select * from finish();
rollback;
