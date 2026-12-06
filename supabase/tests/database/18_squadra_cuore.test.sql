-- US_FD_31: scelta della squadra del cuore (FD-RF-31, UC-FD-04). Le query ripetono
-- squadraCuoreDao: lettura delle squadre e update di utente.squadra_cuore_id
-- sotto la RLS del ruolo authenticated.
-- TC_1.5_2, TC_1.5_3 (TCS §1.1.5, TP §11.1.5); TC_1.5_1 (nessuna squadra
-- selezionata) si ferma nell'app, prima del database.
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
--   tc15_mario   (mario.rossi92) in creazione account, nessuna squadra salvata
--   tc15_giulia  ha già salvato la Sarnese
-- Solofra e Sarnese ci sono già se si caricano i dati di prova.
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone US31');
insert into public.squadra (nome, citta, girone_id)
select s.nome, s.citta, g.id
from public.girone g
cross join (values ('Solofra', 'Solofra'), ('Sarnese', 'Sarno')) as s (nome, citta)
where g.nome = 'Girone US31'
on conflict (nome) do nothing;

-- senza squadra_cuore_id il trigger salva NULL (primo passo della registrazione)
insert into auth.users (id, email, raw_user_meta_data) values
  ('a3100000-0000-4000-8000-000000000001', 'mario.rossi.us31@example.it',
   jsonb_build_object('nome_utente', 'tc15_mario'));

insert into auth.users (id, email, raw_user_meta_data)
select 'a3100000-0000-4000-8000-000000000002', 'giulia.us31@example.it',
       jsonb_build_object('nome_utente', 'tc15_giulia', 'squadra_cuore_id', id)
from public.squadra where nome = 'Sarnese';

-- ---------------------------------------------------------------
-- come tc15_mario
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a3100000-0000-4000-8000-000000000001"}';

select ok(
  (select count(*) from public.squadra where nome in ('Solofra', 'Sarnese')) = 2,
  'l''utente autenticato legge l''elenco delle squadre di Serie D');

-- TC_1.5_2: prima scelta
select is(
  (select squadra_cuore_id from public.utente where id = 'a3100000-0000-4000-8000-000000000001'),
  null,
  'TC_1.5_2 in creazione account non c''è ancora una squadra del cuore');

select lives_ok(
  $$update public.utente set squadra_cuore_id = (select id from public.squadra where nome = 'Solofra')
    where id = 'a3100000-0000-4000-8000-000000000001'$$,
  'TC_1.5_2 il salvataggio va a buon fine');

select is(
  (select s.nome::text from public.utente u join public.squadra s on s.id = u.squadra_cuore_id
   where u.id = 'a3100000-0000-4000-8000-000000000001'),
  'Solofra',
  'TC_1.5_2 il Solofra è associato al profilo');

-- errore: squadra che non è nell'elenco, il profilo mantiene la precedente
select throws_ok(
  $$update public.utente set squadra_cuore_id = -1
    where id = 'a3100000-0000-4000-8000-000000000001'$$,
  '23503',
  null,
  'una squadra che non esiste viene rifiutata');

select is(
  (select s.nome::text from public.utente u join public.squadra s on s.id = u.squadra_cuore_id
   where u.id = 'a3100000-0000-4000-8000-000000000001'),
  'Solofra',
  'dopo l''errore resta la squadra precedente');

-- non si cambia la squadra di un altro utente: la RLS non trova la riga
select lives_ok(
  $$update public.utente set squadra_cuore_id = (select id from public.squadra where nome = 'Solofra')
    where id = 'a3100000-0000-4000-8000-000000000002'$$,
  'l''update sul profilo di un altro utente non dà errore ma non tocca righe');

-- ---------------------------------------------------------------
-- TC_1.5_3: come tc15_giulia, Sarnese già salvata, sceglie il Solofra
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub": "a3100000-0000-4000-8000-000000000002"}';

select is(
  (select s.nome::text from public.utente u join public.squadra s on s.id = u.squadra_cuore_id
   where u.id = 'a3100000-0000-4000-8000-000000000002'),
  'Sarnese',
  'TC_1.5_3 la Sarnese è salvata e l''update di tc15_mario non l''ha cambiata');

select lives_ok(
  $$update public.utente set squadra_cuore_id = (select id from public.squadra where nome = 'Solofra')
    where id = 'a3100000-0000-4000-8000-000000000002'$$,
  'TC_1.5_3 il salvataggio va a buon fine');

select is(
  (select s.nome::text from public.utente u join public.squadra s on s.id = u.squadra_cuore_id
   where u.id = 'a3100000-0000-4000-8000-000000000002'),
  'Solofra',
  'TC_1.5_3 il Solofra sostituisce la Sarnese');

reset role;

select is(
  (select count(*)::int from public.utente
   where id::text like 'a3100000-%'
     and squadra_cuore_id = (select id from public.squadra where nome = 'Solofra')),
  2,
  'entrambi i profili hanno il Solofra, ognuno salvato dal proprio utente');

select * from finish();
rollback;
