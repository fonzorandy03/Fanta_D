-- Una risposta email fallita lascia la prenotazione privata e non registra l'invito.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into public.girone (nome) values ('Invio Test');
insert into public.squadra (nome, citta, girone_id)
select 'Squadra Invio Test', 'Salerno', id from public.girone where nome = 'Invio Test';
insert into public.lega (id, nome, girone_id)
select 'da000000-0000-4000-8000-000000000001', 'Lega Invio Test', id
from public.girone where nome = 'Invio Test';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('da000000-0000-4000-8000-000000000002'::uuid, 'presidente-invio@example.test', 'presidente_invio'),
  ('da000000-0000-4000-8000-000000000003'::uuid, 'destinatario-invio@example.test', 'destinatario_invio'),
  ('da000000-0000-4000-8000-000000000004'::uuid, 'membro-invio@example.test', 'membro_invio')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Squadra Invio Test';

insert into public.partecipazione (lega_id, utente_id, ruolo) values
  ('da000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000002', 'presidente'),
  ('da000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000004', 'fanta_allenatore');

select is(has_function_privilege('authenticated', 'public.prepara_invio_invito(uuid,uuid,text)', 'execute'),
  false, 'il client non può prenotare un invio direttamente');
select is(has_function_privilege('authenticated', 'public.conferma_invio_invito(uuid,uuid)', 'execute'),
  false, 'il client non può confermare un invio direttamente');

select throws_ok($$select public.prepara_invio_invito('da000000-0000-4000-8000-000000000004',
  'da000000-0000-4000-8000-000000000001', 'destinatario-invio@example.test')$$,
  'P2021', null, 'un membro non può invitare');
select throws_ok($$select public.prepara_invio_invito('da000000-0000-4000-8000-000000000002',
  'da000000-0000-4000-8000-000000000001', 'sconosciuto@example.test')$$,
  'P2022', null, 'il destinatario deve essere registrato');
select throws_ok($$select public.prepara_invio_invito('da000000-0000-4000-8000-000000000002',
  'da000000-0000-4000-8000-000000000001', 'membro-invio@example.test')$$,
  'P2023', null, 'un membro non può essere invitato di nuovo');

set local role service_role;
create temp table prova_invio as
select (public.prepara_invio_invito('da000000-0000-4000-8000-000000000002',
  'da000000-0000-4000-8000-000000000001', 'DESTINATARIO-INVIO@example.test')->>'id')::uuid as id;
select is((select count(*) from public.invito where lega_id = 'da000000-0000-4000-8000-000000000001'),
  0::bigint, 'senza conferma della spedizione non esiste un invito');
select is(
  (select array_agg(utente_id order by utente_id) from public.partecipazione
    where lega_id = 'da000000-0000-4000-8000-000000000001'),
  array['da000000-0000-4000-8000-000000000002', 'da000000-0000-4000-8000-000000000004']::uuid[],
  'senza conferma della spedizione i partecipanti restano invariati');
select is((public.prepara_invio_invito('da000000-0000-4000-8000-000000000002',
  'da000000-0000-4000-8000-000000000001', 'destinatario-invio@example.test')->>'id')::uuid,
  (select id from prova_invio), 'un retry riusa lo stesso id');
select is(public.conferma_invio_invito('da000000-0000-4000-8000-000000000002', (select id from prova_invio)),
  (select id from prova_invio), 'la conferma registra l’invito con l’id inviato via email');
select is(public.conferma_invio_invito('da000000-0000-4000-8000-000000000002', (select id from prova_invio)),
  (select id from prova_invio), 'una riconferma restituisce lo stesso invito');
select is((select count(*) from public.notifica where utente_id = 'da000000-0000-4000-8000-000000000003'),
  1::bigint, 'la conferma genera una sola notifica');

reset role;
select * from finish();
rollback;
