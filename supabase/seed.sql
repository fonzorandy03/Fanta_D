-- Dati di prova per il database locale, caricati da `npx supabase db reset`.
-- SOLO LOCALE: non caricare mai questo file sul database comune, contiene
-- utenti con password note.
--
-- Utenti di prova per entrare nell'app:
--   presidente@fantad.local   Presidente1!   (Presidente della lega)
--   allenatore@fantad.local   Allenatore1!   (Fanta-allenatore)
-- Lega di prova: dddddddd-0000-0000-0000-000000000001
--
-- La giornata 2 si gioca 7 giorni dopo il caricamento: passati i 7 giorni
-- serve un nuovo `db reset`.

insert into public.girone (nome) values ('Girone H');

insert into public.squadra (nome, citta, girone_id)
select s.nome, s.citta, g.id
from public.girone g
cross join (values
  ('Virtus Valle', 'Valle'),
  ('Atletico Montecorvo', 'Montecorvo'),
  ('Audax Torre Alta', 'Torre Alta'),
  ('Porto Adriatico FC', 'Porto Adriatico'),
  ('Libertas Murgia', 'Murgia'),
  ('Sporting Gargano', 'Gargano')
) as s (nome, citta)
where g.nome = 'Girone H';

-- Giornata 1 giocata, giornata 2 tra 7 giorni
insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato, gol_casa, gol_ospite)
select m.numero, date_trunc('hour', now()) + m.quando, casa.id, ospite.id, m.stato, m.gol_casa, m.gol_ospite
from (values
  (1, interval '-7 days', 'Virtus Valle',     'Sporting Gargano',    'conclusa',    2, 1),
  (1, interval '-7 days', 'Audax Torre Alta', 'Libertas Murgia',     'conclusa',    0, 0),
  (1, interval '-7 days', 'Porto Adriatico FC', 'Atletico Montecorvo', 'conclusa',  1, 3),
  (2, interval '7 days',  'Virtus Valle',     'Atletico Montecorvo', 'programmata', null::int, null::int),
  (2, interval '7 days',  'Audax Torre Alta', 'Porto Adriatico FC',  'programmata', null, null),
  (2, interval '7 days 2 hours', 'Libertas Murgia', 'Sporting Gargano', 'programmata', null, null)
) as m (numero, quando, casa, ospite, stato, gol_casa, gol_ospite)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

-- Utenti di Supabase Auth: il profilo in `utente` lo crea il trigger.
-- I campi token vanno lasciati vuoti e non null, altrimenti l'accesso fallisce.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt(u.password, extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('nome_utente', u.nome_utente, 'squadra_cuore_id', s.id), now(), now(),
  '', '', '', ''
from (values
  ('d1111111-1111-1111-1111-111111111111'::uuid, 'presidente@fantad.local', 'Presidente1!', 'presidente_demo'),
  ('d2222222-2222-2222-2222-222222222222'::uuid, 'allenatore@fantad.local', 'Allenatore1!', 'allenatore_demo')
) as u (id, email, password, nome_utente)
join public.squadra s on s.nome = 'Virtus Valle';

insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users
where id in ('d1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222');

insert into public.lega (id, nome, girone_id)
select 'dddddddd-0000-0000-0000-000000000001', 'Lega Demo', id from public.girone where nome = 'Girone H';

insert into public.regolamento (lega_id) values ('dddddddd-0000-0000-0000-000000000001');

insert into public.partecipazione (utente_id, lega_id, ruolo, nome_squadra) values
  ('d1111111-1111-1111-1111-111111111111', 'dddddddd-0000-0000-0000-000000000001', 'presidente', 'Presidenti Uniti'),
  ('d2222222-2222-2222-2222-222222222222', 'dddddddd-0000-0000-0000-000000000001', 'fanta_allenatore', 'Atletico Divano');
