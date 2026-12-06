-- US_FD_24: adesione a una lega tramite invito (FD-RF-24, UC-FD-05 passi 5-8, 7.a, 6.a1)
-- con le funzioni leggi_invito e rispondi_invito. TC_2.2_5, TC_2.2_6, TC_2.2_7, TC_2.2_9
-- (TCS §1.2.2, TP §11.2.2). Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
--   mario.rossi92  Presidente di "Lega dell'Irpinia"
--   luca_bianchi   (luca.bianchi@example.it) invitato
--   giulia.neri    utente estraneo all'invito
-- I nomi utente hanno il prefisso tc22_ per non scontrarsi con il seed, che ha
-- già mario.rossi92 e luca_bianchi (come in 15_creazione_lega).
-- Nella stessa transazione now() non cambia: le età degli inviti sono esatte.
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone US24');
insert into public.squadra (nome, citta, girone_id)
select 'Avellino US24', 'Avellino', id from public.girone where nome = 'Girone US24';

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a1000000-0000-4000-8000-000000000001'::uuid, 'mario.rossi92@example.it', 'tc22_mario'),
  ('a1000000-0000-4000-8000-000000000002'::uuid, 'luca.bianchi@example.it',  'tc22_luca'),
  ('a1000000-0000-4000-8000-000000000003'::uuid, 'giulia.neri@example.it',   'tc22_giulia')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Avellino US24';

insert into public.lega (id, nome, girone_id)
values ('b2000000-0000-4000-8000-000000000001', 'Lega dell''Irpinia',
        (select id from public.girone where nome = 'Girone US24'));
insert into public.regolamento (lega_id) values ('b2000000-0000-4000-8000-000000000001');
insert into public.partecipazione (utente_id, lega_id, ruolo)
values ('a1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'presidente');

-- =================================================================
-- TC_2.2_5: invito già accettato, inviato da 2 giorni (VLI1)
-- =================================================================
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio, stato)
values ('c0000000-0000-4000-8000-000000000005', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '2 days', 'accettato');

-- come luca_bianchi
set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.leggi_invito('c0000000-0000-4000-8000-000000000005'), null::jsonb,
  'TC_2.2_5 il link di un invito già accettato NON è valido');
select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000005', true), null::text,
  'TC_2.2_5 NON si accetta di nuovo un invito già accettato');
select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000005', false), null::text,
  'TC_2.2_5 NON si rifiuta un invito già accettato');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000005'), 'accettato',
  'TC_2.2_5 lo stato dell''invito resta accettato');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 0::bigint,
  'TC_2.2_5 il Presidente NON riceve notifiche');

-- =================================================================
-- TC_2.2_6: invito inviato da 8 giorni (SLI1)
-- =================================================================
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio)
values ('c0000000-0000-4000-8000-000000000006', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '8 days');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.leggi_invito('c0000000-0000-4000-8000-000000000006'), null::jsonb,
  'TC_2.2_6 il link di un invito inviato da 8 giorni NON è valido');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000006'), 'scaduto',
  'TC_2.2_6 l''invito passa allo stato scaduto');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000006', true), null::text,
  'TC_2.2_6 NON si accetta un invito scaduto');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000006'), 'scaduto',
  'TC_2.2_6 l''invito resta scaduto dopo il tentativo di accettarlo');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 0::bigint,
  'TC_2.2_6 il Presidente NON riceve notifiche');

-- Confine dei 7 giorni: 168 ore esatte → ancora valido
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio)
values ('c0000000-0000-4000-8000-000000000061', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '168 hours');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select isnt(public.leggi_invito('c0000000-0000-4000-8000-000000000061'), null::jsonb,
  'TC_2.2_6 confine: un invito inviato da 168 ore esatte è ancora valido');
select is(public.leggi_invito('c0000000-0000-4000-8000-000000000061') ->> 'nome_lega', 'Lega dell''Irpinia',
  'TC_2.2_6 confine: a 168 ore esatte l''invitato vede i dettagli della lega');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000061'), 'inviato',
  'TC_2.2_6 confine: a 168 ore esatte l''invito resta inviato');

-- chiude l'invito di confine per poterne creare un altro in attesa
update public.invito set stato = 'annullato' where id = 'c0000000-0000-4000-8000-000000000061';

-- Confine dei 7 giorni: 168 ore + 1 secondo → scaduto
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio)
values ('c0000000-0000-4000-8000-000000000062', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '168 hours 1 second');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.leggi_invito('c0000000-0000-4000-8000-000000000062'), null::jsonb,
  'TC_2.2_6 confine: un invito inviato da 168 ore e 1 secondo NON è valido');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000062'), 'scaduto',
  'TC_2.2_6 confine: a 168 ore e 1 secondo l''invito passa a scaduto');

-- =================================================================
-- Invito di luca_bianchi inviato da 1 giorno: prima i tentativi di chi non deve
-- rispondere, poi TC_2.2_7
-- =================================================================
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio)
values ('c0000000-0000-4000-8000-000000000007', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '1 day');

-- come giulia.neri, che non è la destinataria
set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000003"}';

select is(public.leggi_invito('c0000000-0000-4000-8000-000000000007'), null::jsonb,
  'un utente diverso dal destinatario NON legge l''invito');
select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000007', true), null::text,
  'un utente diverso dal destinatario NON accetta l''invito');
select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000007', false), null::text,
  'un utente diverso dal destinatario NON rifiuta l''invito');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000007'), 'inviato',
  'dopo i tentativi dell''estraneo l''invito resta inviato');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 0::bigint,
  'dopo i tentativi dell''estraneo il Presidente NON riceve notifiche');

-- come luca_bianchi: update diretto sulla tabella invito, senza rispondi_invito.
-- Si accetta sia un errore sia un update senza effetto: conta che lo stato non cambi.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

do $$
declare
  v_stato text;
begin
  foreach v_stato in array array['in_attesa_approvazione', 'accettato', 'rifiutato'] loop
    begin
      update public.invito set stato = v_stato where id = 'c0000000-0000-4000-8000-000000000007';
    exception when insufficient_privilege or check_violation then
      null;
    end;
  end loop;
end;
$$;

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000007'), 'inviato',
  'il destinatario NON cambia lo stato con un update diretto sulla tabella invito');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 0::bigint,
  'dopo l''update diretto il Presidente NON riceve notifiche');

-- TC_2.2_7: luca_bianchi seleziona "Rifiuta" (RFA1)
set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000007', false), 'rifiutato',
  'TC_2.2_7 il rifiuto restituisce lo stato rifiutato');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000007'), 'rifiutato',
  'TC_2.2_7 l''invito passa allo stato rifiutato');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 1::bigint,
  'TC_2.2_7 il Presidente riceve una notifica');
select ok((select messaggio ~* 'rifiut' from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'),
  'TC_2.2_7 la notifica riporta l''esito negativo');
select is((select count(*) from public.partecipazione where lega_id = 'b2000000-0000-4000-8000-000000000001'), 1::bigint,
  'TC_2.2_7 l''elenco dei partecipanti resta invariato');

-- =================================================================
-- TC_2.2_9: luca_bianchi seleziona "Accetta invito", inviato da 1 giorno (RFA2)
-- =================================================================
insert into public.invito (id, lega_id, destinatario_id, email_destinatario, data_invio)
values ('c0000000-0000-4000-8000-000000000009', 'b2000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000002', 'luca.bianchi@example.it',
        now() - interval '1 day');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.rispondi_invito('c0000000-0000-4000-8000-000000000009', true), 'in_attesa_approvazione',
  'TC_2.2_9 l''accettazione restituisce lo stato in_attesa_approvazione');

reset role;
select is((select stato from public.invito where id = 'c0000000-0000-4000-8000-000000000009'), 'in_attesa_approvazione',
  'TC_2.2_9 la richiesta resta in attesa di approvazione');
select is((select count(*) from public.notifica where utente_id = 'a1000000-0000-4000-8000-000000000001'), 2::bigint,
  'TC_2.2_9 il Presidente riceve una nuova notifica');
select is((select count(*) from public.partecipazione where lega_id = 'b2000000-0000-4000-8000-000000000001'), 1::bigint,
  'TC_2.2_9 nessuna nuova riga in partecipazione');
select is((select count(*) from public.partecipazione
           where utente_id = 'a1000000-0000-4000-8000-000000000002'), 0::bigint,
  'TC_2.2_9 luca_bianchi NON è ancora tra i partecipanti');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a1000000-0000-4000-8000-000000000002"}';

select is(public.leggi_invito('c0000000-0000-4000-8000-000000000009'), null::jsonb,
  'TC_2.2_9 dopo l''accettazione il link NON è più valido');

-- =================================================================
-- Invito doppio (UC-FD-05 4.c1): con la richiesta di luca_bianchi in
-- in_attesa_approvazione il Presidente NON lo invita di nuovo. In main l'invito
-- passa da prepara_invio_invito, che l'Edge Function chiama come service_role.
-- =================================================================
reset role;
set local role service_role;

select throws_ok(
  $$select public.prepara_invio_invito('a1000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001', 'luca.bianchi@example.it')$$,
  'P2023', 'invito_duplicato',
  'con un invito in_attesa_approvazione prepara_invio_invito allo stesso utente fallisce con invito_duplicato');

reset role;

select * from finish();
rollback;
