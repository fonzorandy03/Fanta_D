-- Compilazione della scheda partita (US_FD_06, UC-FD-02)
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Compila');
insert into public.squadra (nome, citta, girone_id)
select s.nome, 'Città', g.id
from public.girone g
cross join (values ('Compila Uno'), ('Compila Due'), ('Compila Tre'), ('Compila Quattro')) as s (nome)
where g.nome = 'Girone Compila';

insert into public.partita (id, numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id)
overriding system value
select m.id, 5, now() + interval '3 days', casa.id, ospite.id
from (values (9101, 'Compila Uno', 'Compila Due'),
             (9102, 'Compila Tre', 'Compila Quattro')) as m (id, casa, ospite)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

-- 9201-9205 di Compila Uno, 9211-9215 di Compila Due, 9221 di Compila Tre
insert into public.calciatore (id, nome, cognome, ruolo, squadra_id)
overriding system value
select c.id, 'Nome', 'Compila' || c.id, c.ruolo, s.id
from (values
  (9201, 'attaccante', 'Compila Uno'), (9202, 'portiere', 'Compila Uno'),
  (9203, 'difensore', 'Compila Uno'), (9204, 'centrocampista', 'Compila Uno'),
  (9205, 'difensore', 'Compila Uno'),
  (9211, 'portiere', 'Compila Due'), (9212, 'difensore', 'Compila Due'),
  (9213, 'centrocampista', 'Compila Due'), (9214, 'attaccante', 'Compila Due'),
  (9215, 'attaccante', 'Compila Due'),
  (9221, 'attaccante', 'Compila Tre')
) as c (id, ruolo, squadra)
join public.squadra s on s.nome = c.squadra;

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('e1111111-1111-1111-1111-111111111111'::uuid, 'pres.compila@test.it', 'compila_pres'),
  ('e2222222-2222-2222-2222-222222222222'::uuid, 'all.compila@test.it', 'compila_allen'),
  ('e3333333-3333-3333-3333-333333333333'::uuid, 'est.compila@test.it', 'compila_estr')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Compila Uno';

insert into public.lega (id, nome, girone_id)
select 'eeeeeeee-0000-0000-0000-000000000001', 'Lega Compila', id
from public.girone where nome = 'Girone Compila';
insert into public.regolamento (lega_id) values ('eeeeeeee-0000-0000-0000-000000000001');
insert into public.partecipazione (utente_id, lega_id, ruolo) values
  ('e1111111-1111-1111-1111-111111111111', 'eeeeeeee-0000-0000-0000-000000000001', 'presidente'),
  ('e2222222-2222-2222-2222-222222222222', 'eeeeeeee-0000-0000-0000-000000000001', 'fanta_allenatore');

-- le schede nascono come nell'app: il Presidente salva le partite
set local role authenticated;
set local request.jwt.claims = '{"sub": "e1111111-1111-1111-1111-111111111111"}';
select public.salva_partite_giornata('eeeeeeee-0000-0000-0000-000000000001', 5, '{9101, 9102}');
reset role;

-- id fissi: ...01 e ...02 del fanta-allenatore, ...03 e ...04 del Presidente
update public.scheda_di_giornata s
set id = ('f0000000-0000-0000-0000-00000000000' || m.n)::uuid
from public.partecipazione pa,
     (values (1, 'e2222222-2222-2222-2222-222222222222'::uuid, 9101),
             (2, 'e2222222-2222-2222-2222-222222222222'::uuid, 9102),
             (3, 'e1111111-1111-1111-1111-111111111111'::uuid, 9101),
             (4, 'e1111111-1111-1111-1111-111111111111'::uuid, 9102)) as m (n, utente, partita)
where pa.id = s.partecipazione_id and pa.utente_id = m.utente and s.partita_id = m.partita;

-- ---------------------------------------------------------------
-- come il fanta-allenatore: lettura
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "e2222222-2222-2222-2222-222222222222"}';

select is(
  public.mie_schede('eeeeeeee-0000-0000-0000-000000000001') ->> 'lega', 'Lega Compila',
  'mie_schede restituisce il nome della lega');

select is(
  (select array_agg(s ->> 'id' order by s ->> 'id')
   from jsonb_array_elements(public.mie_schede('eeeeeeee-0000-0000-0000-000000000001') -> 'giornate' -> 0 -> 'schede') s),
  array['f0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002'],
  'mie_schede restituisce solo le schede di chi chiama');

select is(
  public.mie_schede('eeeeeeee-0000-0000-0000-000000000001') -> 'giornate' -> 0 -> 'schede' -> 0 ->> 'stato',
  'da_compilare', 'una scheda nuova risulta da compilare');

select is(
  public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') ->> 'lega_id', 'eeeeeeee-0000-0000-0000-000000000001',
  'il dettaglio dice di quale lega è la scheda');

select is(
  public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') ->> 'chiusa', 'false',
  'prima dell''inizio la scheda è aperta');

select is(
  public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') -> 'squadra_casa' ->> 'nome', 'Compila Uno',
  'il dettaglio contiene la squadra di casa');

select is(
  (select array_agg(c ->> 'ruolo')
   from jsonb_array_elements(public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') -> 'squadra_casa' -> 'calciatori') c),
  array['portiere', 'difensore', 'difensore', 'centrocampista', 'attaccante'],
  'la rosa è ordinata per ruolo');

select is(
  (public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') ->> 'bonus_gol')::numeric, 3::numeric,
  'il dettaglio contiene il bonus gol del regolamento');

select throws_ok(
  $$select public.dettaglio_scheda('f0000000-0000-0000-0000-000000000003')$$,
  '42501', 'Questa scheda non è tua', 'NON si legge il dettaglio della scheda di un altro');

-- ---------------------------------------------------------------
-- come il fanta-allenatore: casi negati
-- ---------------------------------------------------------------
select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000003', 2, 1, '{9201,9202,9203,9211,9212}')$$,
  '42501', 'Questa scheda non è tua', 'NON si salva la scheda di un altro');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000099', 2, 1, '{9201,9202,9203,9211,9212}')$$,
  '42501', 'Questa scheda non è tua', 'NON si salva una scheda che non esiste');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 21, 1, '{9201,9202,9203,9211,9212}')$$,
  'P0001', 'Il risultato deve essere composto da numeri interi tra 0 e 20', 'NON si accettano 21 gol (4.a)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, -1, '{9201,9202,9203,9211,9212}')$$,
  'P0001', 'Il risultato deve essere composto da numeri interi tra 0 e 20', 'NON si accettano gol negativi (4.a)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', null, 1, '{9201,9202,9203,9211,9212}')$$,
  'P0001', 'Il risultato deve essere composto da numeri interi tra 0 e 20', 'NON si accetta un risultato incompleto (4.a)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9202,9203,9211}')$$,
  'P0001', 'Devi schierare esattamente 5 calciatori', 'NON bastano 4 calciatori (4.b)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9202,9203,9211,9212,9213}')$$,
  'P0001', 'Devi schierare esattamente 5 calciatori', 'NON si schierano 6 calciatori (4.b)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9201,9203,9211,9212}')$$,
  'P0001', 'Devi schierare esattamente 5 calciatori', 'NON si schiera due volte lo stesso calciatore');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9202,9203,9211,null}')$$,
  'P0001', 'Devi schierare esattamente 5 calciatori', 'un valore vuoto non conta come calciatore');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, null)$$,
  'P0001', 'Devi schierare esattamente 5 calciatori', 'senza calciatori non si salva (4.b)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9202,9203,9211,9221}')$$,
  'P0001', 'I calciatori scelti non giocano in questa partita', 'NON si schiera un calciatore di un''altra partita');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9202,9203,9204,9205}')$$,
  'P0001', 'Non puoi salvare: manca almeno un calciatore del Compila Due', 'NON si schiera solo la squadra di casa (4.c)');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9211,9212,9213,9214,9215}')$$,
  'P0001', 'Non puoi salvare: manca almeno un calciatore del Compila Uno', 'NON si schiera solo la squadra ospite (4.c)');

select is(
  (select stato from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000001'),
  'da_compilare', 'dopo gli errori la scheda non è cambiata');

select is(
  (select count(*) from public.schieramento where scheda_id = 'f0000000-0000-0000-0000-000000000001'),
  0::bigint, 'dopo gli errori non risulta nessun calciatore schierato');

-- ---------------------------------------------------------------
-- salvataggio e nuovo salvataggio
-- ---------------------------------------------------------------
select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000001', 0, 20, '{9201,9202,9203,9204,9211}') ->> 'esito',
  'salvata', 'una scheda valida si salva, con 0 e 20 compresi');

select results_eq(
  $$select stato, gol_casa_pronostico::int, gol_ospite_pronostico::int, data_salvataggio is not null
    from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000001'$$,
  $$values ('salvata'::text, 0, 20, true)$$,
  'stato, pronostico e data di salvataggio sono registrati');

select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000001', 2, 1, '{9201,9211,9212,9213,9214}') ->> 'esito',
  'salvata', 'una scheda salvata si può salvare di nuovo');

select is(
  (select array_agg(calciatore_id order by calciatore_id) from public.schieramento
   where scheda_id = 'f0000000-0000-0000-0000-000000000001'),
  array[9201, 9211, 9212, 9213, 9214], 'i calciatori schierati vengono sostituiti');

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 5, 5, '{9201,9202,9203,9204,9205}')$$,
  'P0001', null, 'un salvataggio errato su una scheda già salvata viene rifiutato');

select results_eq(
  $$select gol_casa_pronostico::int, gol_ospite_pronostico::int,
           (select count(*)::int from public.schieramento sc where sc.scheda_id = s.id and sc.calciatore_id = 9214)
    from public.scheda_di_giornata s where id = 'f0000000-0000-0000-0000-000000000001'$$,
  $$values (2, 1, 1)$$,
  'e lascia intatto quanto salvato prima');

select is(
  (select count(*) from jsonb_array_elements(
     public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') -> 'squadra_ospite' -> 'calciatori') c
   where (c ->> 'schierato')::boolean),
  4::bigint, 'riaprendo la scheda i calciatori schierati risultano segnati');

-- ---------------------------------------------------------------
-- niente scrittura diretta
-- ---------------------------------------------------------------
select throws_ok(
  $$update public.scheda_di_giornata set gol_casa_pronostico = 9 where id = 'f0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'NON si modifica la scheda senza la funzione');
select throws_ok(
  $$insert into public.schieramento (scheda_id, calciatore_id) values ('f0000000-0000-0000-0000-000000000001', 9215)$$,
  '42501', null, 'NON si aggiunge un sesto calciatore senza la funzione');
select throws_ok(
  $$delete from public.schieramento where scheda_id = 'f0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'NON si tolgono calciatori senza la funzione');
select throws_ok(
  $$delete from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'NON si cancella una scheda');

select throws_ok(
  $$select public.scheda_chiusa('f0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'le funzioni interne NON si chiamano dall''app');
select throws_ok(
  $$select public.rosa_della_scheda('f0000000-0000-0000-0000-000000000001', 1)$$,
  '42501', null, 'la rosa di una scheda si legge solo dal dettaglio');

-- ---------------------------------------------------------------
-- il Presidente e un estraneo
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "e1111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 3, 3, '{9201,9202,9203,9211,9212}')$$,
  '42501', 'Questa scheda non è tua', 'neanche il Presidente salva la scheda di un altro');

select is(
  (select count(*) from jsonb_array_elements(
     public.mie_schede('eeeeeeee-0000-0000-0000-000000000001') -> 'giornate' -> 0 -> 'schede')),
  2::bigint, 'anche il Presidente riceve solo le proprie schede');

set local request.jwt.claims = '{"sub": "e3333333-3333-3333-3333-333333333333"}';

select throws_ok(
  $$select public.mie_schede('eeeeeeee-0000-0000-0000-000000000001')$$,
  '42501', 'Non partecipi a questa lega', 'un estraneo NON legge le schede della lega');
select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 3, 3, '{9201,9202,9203,9211,9212}')$$,
  '42501', 'Questa scheda non è tua', 'un estraneo NON salva schede');

-- ---------------------------------------------------------------
-- utente non autenticato
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '';

select throws_ok(
  $$select public.salva_scheda('f0000000-0000-0000-0000-000000000001', 3, 3, '{9201,9202,9203,9211,9212}')$$,
  '42501', null, 'chi non è autenticato NON salva schede');
select throws_ok(
  $$select public.mie_schede('eeeeeeee-0000-0000-0000-000000000001')$$,
  '42501', null, 'chi non è autenticato NON legge le schede');
select throws_ok(
  $$select public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'chi non è autenticato NON legge il dettaglio');

-- ---------------------------------------------------------------
-- giornata iniziata (4.d): basta un anticipo dell'altra partita
-- ---------------------------------------------------------------
reset role;
update public.partita set data_ora = now() - interval '1 minute' where id = 9102;

set local role authenticated;
set local request.jwt.claims = '{"sub": "e2222222-2222-2222-2222-222222222222"}';

select is(
  public.dettaglio_scheda('f0000000-0000-0000-0000-000000000001') ->> 'chiusa', 'true',
  'a giornata iniziata la scheda risulta chiusa');

select is(
  (select s ->> 'stato'
   from jsonb_array_elements(public.mie_schede('eeeeeeee-0000-0000-0000-000000000001') -> 'giornate' -> 0 -> 'schede') s
   where s ->> 'id' = 'f0000000-0000-0000-0000-000000000001'),
  'chiusa', 'anche l''elenco la mostra chiusa, pure per la partita non ancora giocata');

select is(
  (select stato from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000001'),
  'salvata', 'la colonna stato non cambia da sola: la chiusura è calcolata');

select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000001', 7, 7, '{9201,9202,9203,9211,9212}'),
  '{"esito": "chiusa", "salvata_almeno_una_volta": true}'::jsonb,
  'salvando in ritardo si riceve l''esito chiusa');

select results_eq(
  $$select stato, gol_casa_pronostico::int, gol_ospite_pronostico::int
    from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000001'$$,
  $$values ('chiusa'::text, 2, 1)$$,
  'la chiusura resta registrata e il pronostico precedente non cambia');

select is(
  (select array_agg(calciatore_id order by calciatore_id) from public.schieramento
   where scheda_id = 'f0000000-0000-0000-0000-000000000001'),
  array[9201, 9211, 9212, 9213, 9214], 'anche i calciatori restano quelli di prima');

select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000002', 99, null, '{}'),
  '{"esito": "chiusa", "salvata_almeno_una_volta": false}'::jsonb,
  'anche con dati errati un salvataggio tardivo chiude la scheda mai salvata');

select is(
  (select stato from public.scheda_di_giornata where id = 'f0000000-0000-0000-0000-000000000002'),
  'chiusa', 'la scheda mai salvata risulta chiusa');

-- una scheda segnata chiusa resta chiusa anche se il calendario cambia
reset role;
update public.partita set data_ora = now() + interval '3 days' where id = 9102;

set local role authenticated;
set local request.jwt.claims = '{"sub": "e2222222-2222-2222-2222-222222222222"}';

select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000001', 4, 4, '{9201,9202,9203,9211,9212}') ->> 'esito',
  'chiusa', 'una scheda con stato chiusa non si riapre');

-- e si chiude anche se è la giornata di lega a non essere più aperta
reset role;
update public.giornata_di_lega set stato = 'in_corso'
where lega_id = 'eeeeeeee-0000-0000-0000-000000000001';

set local role authenticated;
set local request.jwt.claims = '{"sub": "e1111111-1111-1111-1111-111111111111"}';

select is(
  public.salva_scheda('f0000000-0000-0000-0000-000000000003', 1, 1, '{9201,9202,9203,9211,9212}') ->> 'esito',
  'chiusa', 'con la giornata di lega non più aperta la scheda è chiusa');

-- ---------------------------------------------------------------
-- le cancellazioni a cascata continuano a funzionare
-- ---------------------------------------------------------------
select lives_ok(
  $$delete from public.partecipazione
    where lega_id = 'eeeeeeee-0000-0000-0000-000000000001' and utente_id = 'e2222222-2222-2222-2222-222222222222'$$,
  'il Presidente rimuove un partecipante che ha schede compilate');

reset role;
select is(
  (select count(*) from public.scheda_di_giornata where lega_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  2::bigint, 'le schede del partecipante rimosso si cancellano');

select * from finish();
rollback;
