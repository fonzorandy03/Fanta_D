-- Notifiche e segnalazioni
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

-- La registrazione passa nome utente e squadra del cuore, come fa l'app
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('22222222-2222-2222-2222-222222222222'::uuid, 'allenatore@test.it', 'test_allenatore'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'estraneo@test.it', 'test_estraneo'),
  ('44444444-4444-4444-4444-444444444444'::uuid, 'admin@test.it', 'test_admin')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';
update public.utente set tipo_account = 'amministratore' where id = '44444444-4444-4444-4444-444444444444';


insert into public.notifica (utente_id, messaggio) values ('22222222-2222-2222-2222-222222222222', 'Sei stato invitato nella Lega Test');

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is((select count(*) from public.notifica), 1::bigint, 'l''utente vede la sua notifica');

select lives_ok($$update public.notifica set letta = true$$, 'l''utente segna la notifica come letta');

select throws_ok($$update public.notifica set messaggio = 'cambiato'$$,
  '42501', null, 'l''utente NON cambia il testo della notifica');

select throws_ok($$insert into public.notifica (utente_id, messaggio) values ('22222222-2222-2222-2222-222222222222', 'finta')$$,
  '42501', null, 'l''utente NON crea notifiche');

select lives_ok($$insert into public.segnalazione (utente_id, descrizione) values ('22222222-2222-2222-2222-222222222222', 'La classifica non si aggiorna')$$,
  'l''utente invia una segnalazione');

select throws_ok($$insert into public.segnalazione (utente_id, descrizione) values ('33333333-3333-3333-3333-333333333333', 'a nome di un altro')$$,
  '42501', null, 'l''utente NON invia segnalazioni a nome di altri');

select throws_ok($$insert into public.segnalazione (utente_id, descrizione, stato) values ('22222222-2222-2222-2222-222222222222', 'già risolta', 'risolta')$$,
  '42501', null, 'una segnalazione nuova NON nasce già risolta');

select throws_ok($$insert into public.segnalazione (utente_id, descrizione) values ('22222222-2222-2222-2222-222222222222', '')$$,
  '23514', null, 'NON si invia una segnalazione vuota');

select lives_ok($$update public.segnalazione set stato = 'risolta'$$,
  'il cambio di stato da parte dell''autore non tocca righe (vedi sotto)');

select is((select stato from public.segnalazione), 'aperta', 'l''autore NON cambia lo stato della segnalazione');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.notifica), 0::bigint, 'un altro utente NON vede le notifiche altrui');
select is((select count(*) from public.segnalazione), 0::bigint, 'un altro utente NON vede le segnalazioni altrui');

select lives_ok($$update public.notifica set letta = false$$,
  'la modifica delle notifiche altrui non tocca righe (vedi sotto)');

-- come l'amministratore
set local role authenticated;
set local request.jwt.claims = '{"sub": "44444444-4444-4444-4444-444444444444"}';

select is((select count(*) from public.segnalazione where utente_id = '22222222-2222-2222-2222-222222222222'), 1::bigint,
  'l''amministratore vede le segnalazioni');

select lives_ok($$update public.segnalazione set stato = 'in_lavorazione' where utente_id = '22222222-2222-2222-2222-222222222222'$$,
  'l''amministratore cambia lo stato della segnalazione');

-- come sistema (postgres, senza RLS)
reset role;

select is((select stato from public.segnalazione where utente_id = '22222222-2222-2222-2222-222222222222'), 'in_lavorazione',
  'lo stato è quello deciso dall''amministratore');

select is((select letta from public.notifica where utente_id = '22222222-2222-2222-2222-222222222222'), true,
  'la notifica resta letta');

select lives_ok($$delete from auth.users where id = '22222222-2222-2222-2222-222222222222'$$, 'si elimina l''account');

select is((select count(*) from public.segnalazione where utente_id = '22222222-2222-2222-2222-222222222222')
        + (select count(*) from public.notifica where utente_id = '22222222-2222-2222-2222-222222222222'), 0::bigint,
  'eliminando l''account spariscono le sue notifiche e segnalazioni');

select * from finish();
rollback;
