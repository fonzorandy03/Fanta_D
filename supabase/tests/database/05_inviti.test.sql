-- Invito per email (FD-RF-20) tramite il flusso della funzione Edge leghe
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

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
-- Lega Altra: Presidente test_estraneo
insert into public.lega (id, nome, girone_id) values ('aaaaaaaa-0000-0000-0000-000000000002', 'Lega Altra', (select id from public.girone where nome = 'Girone Test'));
insert into public.regolamento (lega_id) values ('aaaaaaaa-0000-0000-0000-000000000002');
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-0000-0000-0000-000000000002', 'presidente');

-- La funzione Edge conferma dopo la risposta positiva del provider.
set local role service_role;
select lives_ok($$select public.conferma_invio_invito('11111111-1111-1111-1111-111111111111',
  (public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-0000-0000-0000-000000000001', '  Allenatore@Test.it ')->>'id')::uuid)$$,
  'il Presidente invita un utente partendo dall''email (spazi e maiuscole non contano)');

select throws_ok($$select public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001', 'allenatore@test.it')$$,
  'P2023', 'invito_duplicato', 'NON si manda un secondo invito in attesa');

select throws_ok($$select public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001', 'nessuno@test.it')$$,
  'P2022', 'destinatario_assente', 'NON si invita un''email non registrata');

select throws_ok($$select public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001', 'presidente@test.it')$$,
  'P2023', 'invito_duplicato', 'il Presidente NON invita sé stesso');

select throws_ok($$select public.prepara_invio_invito('33333333-3333-3333-3333-333333333333',
  'aaaaaaaa-0000-0000-0000-000000000001', 'allenatore@test.it')$$,
  'P2021', 'presidente_richiesto', 'chi non è Presidente della lega NON invita');

set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';
select throws_ok($$select public.invia_invito('aaaaaaaa-0000-0000-0000-000000000001', 'estraneo@test.it')$$,
  '42501', null, 'nemmeno il Presidente può registrare direttamente un invito');

select is((select destinatario_id from public.invito where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), '22222222-2222-2222-2222-222222222222'::uuid,
  'l''invito è salvato con l''id del destinatario giusto');

select is((select email_destinatario::text from public.invito where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'allenatore@test.it',
  'l''email dell''invito è quella del destinatario');

select throws_ok(
  $$insert into public.invito (lega_id, destinatario_id, email_destinatario)
    values ('aaaaaaaa-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'estraneo@test.it')$$,
  '42501', null, 'NON si inserisce direttamente un invito');

select is((select count(*) from public.utente), 1::bigint,
  'il Presidente continua a NON vedere i profili degli altri utenti');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.invito), 0::bigint,
  'un estraneo NON vede gli inviti degli altri');

-- come il fanta-allenatore
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

select is((select count(*) from public.lega where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1::bigint,
  'l''invitato vede la lega a cui è invitato');

select throws_ok($$update public.invito set email_destinatario = 'altra@test.it' where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'l''invitato NON cambia l''email dell''invito');

-- L'invitato risponde solo con rispondi_invito (US_FD_24): un update diretto
-- non ha effetto, sia che venga rifiutato sia che non trovi righe aggiornabili.
do $$
begin
  update public.invito set stato = 'accettato' where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001';
exception when insufficient_privilege then
  null;
end;
$$;

select is((select stato from public.invito where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'inviato',
  'l''invitato NON cambia lo stato con un update diretto');

select is(public.rispondi_invito((select id from public.invito where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), true),
  'in_attesa_approvazione', 'l''invitato accetta l''invito con rispondi_invito');

reset role;
select is((select stato from public.invito where lega_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'in_attesa_approvazione',
  'lo stato dell''invito è in_attesa_approvazione (UC-FD-05 passo 8)');

-- come sistema (postgres, senza RLS)
reset role;
insert into public.partecipazione (utente_id, lega_id, ruolo) values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-000000000001', 'fanta_allenatore');

select throws_ok(
  $$insert into public.invito (lega_id, destinatario_id, email_destinatario)
    values ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'sbagliata@test.it')$$,
  'P0001', 'L''email dell''invito non corrisponde al destinatario',
  'nemmeno il sistema salva un invito con un''email diversa da quella del destinatario');

-- come la funzione Edge
set local role service_role;
select throws_ok($$select public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001', 'allenatore@test.it')$$,
  'P2023', 'invito_duplicato', 'NON si invita chi partecipa già');

select lives_ok($$select public.conferma_invio_invito('11111111-1111-1111-1111-111111111111',
  (public.prepara_invio_invito('11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-0000-0000-0000-000000000001', 'estraneo@test.it')->>'id')::uuid)$$,
  'il Presidente invita un altro utente');

set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

select lives_ok($$update public.invito set stato = 'annullato' where destinatario_id = '33333333-3333-3333-3333-333333333333'$$,
  'il Presidente annulla l''invito');

-- come un utente estraneo alla lega
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

select is((select count(*) from public.lega where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint,
  'con l''invito annullato la lega NON è più visibile');

-- come utente non autenticato
set local role anon;
set local request.jwt.claims = '';

select throws_ok($$select public.invia_invito('aaaaaaaa-0000-0000-0000-000000000001', 'estraneo@test.it')$$,
  '42501', null, 'chi non è autenticato NON invia inviti');

select * from finish();
rollback;
