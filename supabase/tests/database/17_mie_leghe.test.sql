-- US_FD_25: visualizzazione delle mie leghe (FD-RF-25). Le query ripetono la lettura di
-- legaDao.leggiMieLeghe: partecipazione dell'utente autenticato, con lega, girone e
-- conteggio dei partecipanti, sotto la RLS del ruolo authenticated.
-- TC_2.4_1, TC_2.4_2 (TCS §1.2.4, TP §11.2.4). Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
--   tc24_presidente  Presidente delle tre leghe
--   tc24_luca        (luca_bianchi) partecipa a Irpinia e amici, invitato al Cilento
--   tc24_sara        (sara.conti) non partecipa ad alcuna lega
--   tc24_giulia      ha accettato un invito a Irpinia, in attesa del Presidente
-- I nomi utente hanno il prefisso tc24_ per non scontrarsi con il seed, che ha
-- già luca_bianchi (come in 15_creazione_lega e 16_adesione_invito).
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone US25');
insert into public.squadra (nome, citta, girone_id)
select 'Avellino US25', 'Avellino', id from public.girone where nome = 'Girone US25';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a2500000-0000-4000-8000-000000000001'::uuid, 'presidente.us25@example.it', 'tc24_presidente'),
  ('a2500000-0000-4000-8000-000000000002'::uuid, 'luca.bianchi.us25@example.it', 'tc24_luca'),
  ('a2500000-0000-4000-8000-000000000003'::uuid, 'sara.conti.us25@example.it', 'tc24_sara'),
  ('a2500000-0000-4000-8000-000000000004'::uuid, 'giulia.neri.us25@example.it', 'tc24_giulia')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Avellino US25';

insert into public.lega (id, nome, girone_id)
select l.id, l.nome, g.id
from (values
  ('b2500000-0000-4000-8000-000000000001'::uuid, 'Lega dell''Irpinia'),
  ('b2500000-0000-4000-8000-000000000002'::uuid, 'Lega degli amici'),
  ('b2500000-0000-4000-8000-000000000003'::uuid, 'Lega del Cilento')
) as l (id, nome)
join public.girone g on g.nome = 'Girone US25';

insert into public.regolamento (lega_id)
select id from public.lega where id::text like 'b2500000-%';

insert into public.partecipazione (utente_id, lega_id, ruolo)
select 'a2500000-0000-4000-8000-000000000001', id, 'presidente'
from public.lega where id::text like 'b2500000-%';

insert into public.partecipazione (utente_id, lega_id, ruolo) values
  ('a2500000-0000-4000-8000-000000000002', 'b2500000-0000-4000-8000-000000000001', 'fanta_allenatore'),
  ('a2500000-0000-4000-8000-000000000002', 'b2500000-0000-4000-8000-000000000002', 'fanta_allenatore');

insert into public.invito (lega_id, destinatario_id, email_destinatario, stato) values
  -- invito ancora "inviato" di tc24_luca per la Lega del Cilento
  ('b2500000-0000-4000-8000-000000000003', 'a2500000-0000-4000-8000-000000000002',
   'luca.bianchi.us25@example.it', 'inviato'),
  -- richiesta di tc24_giulia in attesa di approvazione per la Lega dell'Irpinia
  ('b2500000-0000-4000-8000-000000000001', 'a2500000-0000-4000-8000-000000000004',
   'giulia.neri.us25@example.it', 'in_attesa_approvazione');

-- =================================================================
-- come tc24_luca
-- =================================================================
set local role authenticated;
set local request.jwt.claims = '{"sub": "a2500000-0000-4000-8000-000000000002"}';

select results_eq(
  $$select nome from (
    select l.nome::text as nome, g.nome::text as girone, p.ruolo,
           (select count(*) from public.partecipazione c where c.lega_id = l.id) as partecipanti
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    join public.girone g on g.id = l.girone_id
    where p.utente_id = (select auth.uid())) m order by nome collate "C"$$,
  $$values ('Lega degli amici'), ('Lega dell''Irpinia')$$,
  'TC_2.4_1: tc24_luca vede esattamente Lega dell''Irpinia e Lega degli amici, non la Lega del Cilento');

select is(
  (select count(*) from public.lega where id = 'b2500000-0000-4000-8000-000000000003'),
  1::bigint,
  'Extra: con l''invito "inviato" la RLS fa leggere la Lega del Cilento, per questo serve il filtro sull''utente');

select results_eq(
  $$select partecipanti from (
    select l.nome::text as nome, g.nome::text as girone, p.ruolo,
           (select count(*) from public.partecipazione c where c.lega_id = l.id) as partecipanti
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    join public.girone g on g.id = l.girone_id
    where p.utente_id = (select auth.uid())) m where nome = 'Lega dell''Irpinia'$$,
  $$values (2::bigint)$$,
  'Extra: la richiesta in attesa di tc24_giulia non entra nel conteggio dei partecipanti');

select results_eq(
  $$select girone, ruolo from (
    select l.nome::text as nome, g.nome::text as girone, p.ruolo,
           (select count(*) from public.partecipazione c where c.lega_id = l.id) as partecipanti
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    join public.girone g on g.id = l.girone_id
    where p.utente_id = (select auth.uid())) m order by nome collate "C"$$,
  $$values ('Girone US25', 'fanta_allenatore'), ('Girone US25', 'fanta_allenatore')$$,
  'Extra: per ogni lega si leggono girone e ruolo');

-- =================================================================
-- come tc24_sara
-- =================================================================
set local request.jwt.claims = '{"sub": "a2500000-0000-4000-8000-000000000003"}';

select is_empty(
  $$select l.nome::text as nome, g.nome::text as girone, p.ruolo,
           (select count(*) from public.partecipazione c where c.lega_id = l.id) as partecipanti
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    join public.girone g on g.id = l.girone_id
    where p.utente_id = (select auth.uid())$$,
  'TC_2.4_2: tc24_sara non partecipa ad alcuna lega');

-- =================================================================
-- come utente non autenticato
-- =================================================================
set local role anon;
set local request.jwt.claims = '';

select throws_ok(
  $$select * from public.partecipazione$$,
  '42501', null, 'Extra: un utente anonimo non legge partecipazione');

reset role;

select * from finish();
rollback;
