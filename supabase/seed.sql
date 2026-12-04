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

-- Rose di fantasia (US_FD_06): 8 calciatori per squadra, di tutti i ruoli
insert into public.calciatore (nome, cognome, ruolo, squadra_id)
select c.nome, c.cognome, c.ruolo, s.id
from (values
  ('Virtus Valle', 'Marco', 'Ferrante', 'portiere'),
  ('Virtus Valle', 'Luca', 'Russo', 'difensore'),
  ('Virtus Valle', 'Davide', 'Guarino', 'difensore'),
  ('Virtus Valle', 'Paolo', 'Califano', 'difensore'),
  ('Virtus Valle', 'Andrea', 'Iovine', 'centrocampista'),
  ('Virtus Valle', 'Simone', 'Esposito', 'centrocampista'),
  ('Virtus Valle', 'Gennaro', 'Amato', 'attaccante'),
  ('Virtus Valle', 'Fabio', 'De Feo', 'attaccante'),
  ('Atletico Montecorvo', 'Nicola', 'Landi', 'portiere'),
  ('Atletico Montecorvo', 'Matteo', 'Sorrentino', 'difensore'),
  ('Atletico Montecorvo', 'Carmine', 'Villani', 'difensore'),
  ('Atletico Montecorvo', 'Rocco', 'Pagano', 'difensore'),
  ('Atletico Montecorvo', 'Enzo', 'Marino', 'centrocampista'),
  ('Atletico Montecorvo', 'Alessio', 'Ruggiero', 'centrocampista'),
  ('Atletico Montecorvo', 'Pietro', 'Vitale', 'attaccante'),
  ('Atletico Montecorvo', 'Diego', 'Santoro', 'attaccante'),
  ('Audax Torre Alta', 'Giulio', 'Greco', 'portiere'),
  ('Audax Torre Alta', 'Mattia', 'Coppola', 'difensore'),
  ('Audax Torre Alta', 'Salvatore', 'Ferri', 'difensore'),
  ('Audax Torre Alta', 'Lorenzo', 'Basile', 'difensore'),
  ('Audax Torre Alta', 'Ciro', 'Montella', 'centrocampista'),
  ('Audax Torre Alta', 'Stefano', 'Rinaldi', 'centrocampista'),
  ('Audax Torre Alta', 'Edoardo', 'Caputo', 'attaccante'),
  ('Audax Torre Alta', 'Michele', 'Sala', 'attaccante'),
  ('Porto Adriatico FC', 'Filippo', 'Neri', 'portiere'),
  ('Porto Adriatico FC', 'Tommaso', 'Gallo', 'difensore'),
  ('Porto Adriatico FC', 'Riccardo', 'Serra', 'difensore'),
  ('Porto Adriatico FC', 'Emanuele', 'Fabbri', 'difensore'),
  ('Porto Adriatico FC', 'Vito', 'Monti', 'centrocampista'),
  ('Porto Adriatico FC', 'Claudio', 'Bianco', 'centrocampista'),
  ('Porto Adriatico FC', 'Samuele', 'Orlando', 'attaccante'),
  ('Porto Adriatico FC', 'Yuri', 'Pellegrino', 'attaccante'),
  ('Libertas Murgia', 'Domenico', 'Lorusso', 'portiere'),
  ('Libertas Murgia', 'Francesco', 'Abate', 'difensore'),
  ('Libertas Murgia', 'Antonio', 'Leone', 'difensore'),
  ('Libertas Murgia', 'Giorgio', 'Palmieri', 'difensore'),
  ('Libertas Murgia', 'Mirko', 'Cirillo', 'centrocampista'),
  ('Libertas Murgia', 'Raffaele', 'Conte', 'centrocampista'),
  ('Libertas Murgia', 'Jacopo', 'Martino', 'attaccante'),
  ('Libertas Murgia', 'Elia', 'Fiore', 'attaccante'),
  ('Sporting Gargano', 'Gabriele', 'Longo', 'portiere'),
  ('Sporting Gargano', 'Valerio', 'Rizzo', 'difensore'),
  ('Sporting Gargano', 'Cosimo', 'De Santis', 'difensore'),
  ('Sporting Gargano', 'Alberto', 'Gentile', 'difensore'),
  ('Sporting Gargano', 'Manuel', 'Carbone', 'centrocampista'),
  ('Sporting Gargano', 'Federico', 'Mele', 'centrocampista'),
  ('Sporting Gargano', 'Ivan', 'Sartori', 'attaccante'),
  ('Sporting Gargano', 'Leonardo', 'Grasso', 'attaccante')
) as c (squadra, nome, cognome, ruolo)
join public.squadra s on s.nome = c.squadra;
