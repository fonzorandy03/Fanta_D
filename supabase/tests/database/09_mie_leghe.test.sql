-- US_FD_25: visualizzazione delle mie leghe (TC_2.4_1 e TC_2.4_2)
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Test');
insert into public.squadra (nome, citta, girone_id)
select 'Test Avellino', 'Avellino', g.id from public.girone g where g.nome = 'Girone Test';

-- La registrazione passa nome utente e squadra del cuore, come fa l'app
insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'luca.bianchi@test.it', 'luca_bianchi'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'sara.conti@test.it', 'sara.conti'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'presidente@test.it', 'test_presidente')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Test Avellino';

insert into public.lega (id, nome, girone_id)
select l.id, l.nome, g.id
from (values
  ('aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'Lega dell''Irpinia'),
  ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, 'Lega degli amici'),
  ('aaaaaaaa-0000-0000-0000-000000000003'::uuid, 'Lega del Cilento')
) as l (id, nome)
join public.girone g on g.nome = 'Girone Test';

insert into public.regolamento (lega_id)
select id from public.lega where id::text like 'aaaaaaaa-%';

-- test_presidente è il Presidente di tutte e tre le leghe
insert into public.partecipazione (utente_id, lega_id, ruolo)
select '33333333-3333-3333-3333-333333333333', id, 'presidente'
from public.lega where id::text like 'aaaaaaaa-%';

-- luca_bianchi partecipa solo a Irpinia e amici
insert into public.partecipazione (utente_id, lega_id, ruolo) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore'),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000002', 'fanta_allenatore');

-- e ha un invito ancora in attesa per la Lega del Cilento
insert into public.invito (lega_id, destinatario_id, email_destinatario, stato) values
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'luca.bianchi@test.it', 'inviato');

-- come luca_bianchi
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select results_eq(
  $$select l.nome::text
    from public.partecipazione p
    join public.lega l on l.id = p.lega_id
    where p.utente_id = (select auth.uid())
    order by l.nome::text collate "C"$$,
  $$values ('Lega degli amici'), ('Lega dell''Irpinia')$$,
  'TC_2.4_1: luca_bianchi legge solo le partecipazioni a Irpinia e amici');

-- come sara.conti
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is(
  (select count(*) from public.partecipazione where utente_id = (select auth.uid())),
  0::bigint,
  'TC_2.4_2: sara.conti non ha partecipazioni');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok(
  $$select * from public.partecipazione$$,
  '42501', null, 'Extra: utente anonimo non legge partecipazione');

select * from finish();
rollback;
