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

-- ---------------------------------------------------------------
-- Calcolo dei punteggi (US_FD_26), regolamento +3 / -0,5 / 5
--
-- Giornata 1, pronta per il calcolo:
--   presidente  Virtus Valle - Sporting Gargano   2-1 esatto    7,5
--   allenatore  Virtus Valle - Sporting Gargano   1-1           2,5
--   entrambi    Audax Torre Alta - Libertas Murgia non compilata  0
-- Giornata 3, giocata 2 giorni fa: di una partita mancano le statistiche
-- (caso 4.b). È numerata dopo la 2 per non toccare i dati qui sopra.
-- ---------------------------------------------------------------
insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato, gol_casa, gol_ospite, statistiche_disponibili)
select 3, date_trunc('hour', now()) - interval '2 days', casa.id, ospite.id, 'conclusa', m.gol_casa, m.gol_ospite, m.statistiche
from (values
  ('Virtus Valle',    'Porto Adriatico FC', 1, 0, true),
  ('Libertas Murgia', 'Audax Torre Alta',   2, 2, false)
) as m (casa, ospite, gol_casa, gol_ospite, statistiche)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

update public.partita set statistiche_disponibili = true where numero_giornata = 1;

-- Prestazioni: i calciatori senza riga non hanno né gol né ammonizioni
insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni)
select p.id, c.id, v.gol, v.ammonizioni
from (values
  (1, 'Virtus Valle',     'Amato',    1, 0),
  (1, 'Virtus Valle',     'De Feo',   1, 0),
  (1, 'Virtus Valle',     'Esposito', 0, 1),
  (1, 'Sporting Gargano', 'Sartori',  1, 0),
  (3, 'Virtus Valle',     'De Feo',   1, 0)
) as v (giornata, squadra, cognome, gol, ammonizioni)
join public.squadra s on s.nome = v.squadra
join public.calciatore c on c.squadra_id = s.id and c.cognome = v.cognome
join public.partita p on p.numero_giornata = v.giornata and s.id in (p.squadra_casa_id, p.squadra_ospite_id);

insert into public.giornata_di_lega (id, lega_id, numero) values
  ('dddddddd-0000-0000-0000-000000000101', 'dddddddd-0000-0000-0000-000000000001', 1),
  ('dddddddd-0000-0000-0000-000000000103', 'dddddddd-0000-0000-0000-000000000001', 3);

-- Partite scelte: due per giornata
insert into public.selezione (giornata_id, partita_id)
select g.id, p.id
from (values
  (1, 'Virtus Valle'), (1, 'Audax Torre Alta'),
  (3, 'Virtus Valle'), (3, 'Libertas Murgia')
) as v (giornata, casa)
join public.squadra casa on casa.nome = v.casa
join public.partita p on p.numero_giornata = v.giornata and p.squadra_casa_id = casa.id
join public.giornata_di_lega g
  on g.lega_id = 'dddddddd-0000-0000-0000-000000000001' and g.numero = v.giornata;

insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
select g.lega_id, g.id, pa.id, s.partita_id
from public.giornata_di_lega g
join public.selezione s on s.giornata_id = g.id
join public.partecipazione pa on pa.lega_id = g.lega_id
where g.lega_id = 'dddddddd-0000-0000-0000-000000000001';

-- Le due schede compilate di Virtus Valle - Sporting Gargano
create temp table schede_compilate as
select sc.id, v.gol_casa, v.gol_ospite, p.data_ora
from (values
  ('d1111111-1111-1111-1111-111111111111'::uuid, 2, 1),
  ('d2222222-2222-2222-2222-222222222222'::uuid, 1, 1)
) as v (utente, gol_casa, gol_ospite)
join public.partecipazione pa on pa.utente_id = v.utente
join public.scheda_di_giornata sc on sc.partecipazione_id = pa.id
join public.giornata_di_lega g on g.id = sc.giornata_id and g.numero = 1
join public.partita p on p.id = sc.partita_id
join public.squadra casa on casa.id = p.squadra_casa_id and casa.nome = 'Virtus Valle';

update public.scheda_di_giornata sc
set stato = 'salvata',
    gol_casa_pronostico = c.gol_casa,
    gol_ospite_pronostico = c.gol_ospite,
    data_salvataggio = c.data_ora - interval '1 day'
from schede_compilate c
where sc.id = c.id;

insert into public.schieramento (scheda_id, calciatore_id)
select c.id, ca.id
from schede_compilate c
cross join (values
  ('Virtus Valle', 'Amato'), ('Virtus Valle', 'Esposito'), ('Virtus Valle', 'Russo'),
  ('Sporting Gargano', 'Longo'), ('Sporting Gargano', 'Rizzo')
) as v (squadra, cognome)
join public.squadra s on s.nome = v.squadra
join public.calciatore ca on ca.squadra_id = s.id and ca.cognome = v.cognome;

drop table schede_compilate;

-- ---------------------------------------------------------------
-- Classifica di lega (US_FD_07): la "Lega Irpinia" dei casi TC_4.3 (nel TCS "Lega dell'Irpinia",
-- nome già usato dai test pgTAP),
-- separata dalla Lega Demo, che resta com'è per le card US_FD_26 e US_FD_10.
-- Regolamento +3 / -0,5 / 5. Utenti (password solo locale: Irpinia1!):
--   mario.rossi92@fantad.local   Presidente        154,5 dopo la 12ª
--   luca.bianchi@fantad.local    fanta-allenatore  168,5 dopo la 12ª
--   anna.verdi@fantad.local      fanta-allenatore  161   dopo la 12ª
-- Lega: ffffffff-0000-0000-0000-000000000001
-- La 12ª giornata è pubblicata. La 13ª è pronta per il calcolo:
--   Solofra - Sarnese 2-1   Rossi e Ferrara un gol, Esposito e Gallo ammoniti,
--                           Romano un gol
--   Cavese - Nocerina 1-1   Greco e Neri un gol, Bruno ammonito, Serra due volte
--   mario  2-1 esatto 5 + Rossi 3 = 8;   0-0, nessun punto       -> 8
--   luca   1-0: Ferrara 3 - 0,5 - 0,5 = 2;   2-0: Greco 3 - 1 = 2 -> 4
--   anna   2-1 esatto 5 + 3 + 3 - 0,5 - 0,5 = 10;   1-1 esatto 5 -> 15
-- Dopo la pubblicazione: anna 176, luca 172,5, mario 162,5.
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone I');

insert into public.squadra (nome, citta, girone_id)
select s.nome, s.citta, g.id
from public.girone g
cross join (values
  ('Solofra', 'Solofra'), ('Sarnese', 'Sarno'), ('Cavese', 'Cava de'' Tirreni'), ('Nocerina', 'Nocera Inferiore')
) as s (nome, citta)
where g.nome = 'Girone I';

insert into public.partita
  (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato, gol_casa, gol_ospite, statistiche_disponibili)
select 13, date_trunc('hour', now()) - interval '2 days', casa.id, ospite.id, 'conclusa', m.gol_casa, m.gol_ospite, true
from (values
  ('Solofra', 'Sarnese', 2, 1),
  ('Cavese', 'Nocerina', 1, 1)
) as m (casa, ospite, gol_casa, gol_ospite)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

-- Calendario delle partite in casa (US_FD_09, FD-MU-6 e FD-MU-20): partite future
-- del Girone I, alle 14:30 del giorno indicato. In casa: Solofra 3 volte,
-- Sarnese 2, Cavese 1, Nocerina 1. Nel Girone H, Atletico Montecorvo non ha
-- partite in casa future: serve a provare "nessuna partita".
insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id, stato)
select m.numero, date_trunc('day', now()) + m.giorni * interval '1 day' + interval '14 hours 30 minutes',
  casa.id, ospite.id, 'programmata'
from (values
  (14, 9,  'Solofra', 'Cavese'),
  (14, 9,  'Sarnese', 'Nocerina'),
  (15, 16, 'Cavese',  'Solofra'),
  (16, 23, 'Solofra', 'Nocerina'),
  (16, 23, 'Nocerina', 'Sarnese'),
  (17, 30, 'Sarnese', 'Cavese'),
  (18, 37, 'Solofra', 'Sarnese')
) as m (numero, giorni, casa, ospite)
join public.squadra casa on casa.nome = m.casa
join public.squadra ospite on ospite.nome = m.ospite;

insert into public.calciatore (nome, cognome, ruolo, squadra_id)
select c.nome, c.cognome, c.ruolo, s.id
from (values
  ('Solofra', 'Alessandro', 'Rossi', 'attaccante'),
  ('Solofra', 'Ciro', 'Esposito', 'centrocampista'),
  ('Solofra', 'Marco', 'Ferrara', 'attaccante'),
  ('Solofra', 'Luigi', 'Marino', 'difensore'),
  ('Solofra', 'Paolo', 'Vitale', 'portiere'),
  ('Sarnese', 'Davide', 'Romano', 'attaccante'),
  ('Sarnese', 'Enrico', 'Gallo', 'difensore'),
  ('Sarnese', 'Fabio', 'Conti', 'centrocampista'),
  ('Sarnese', 'Gianni', 'Ricci', 'difensore'),
  ('Sarnese', 'Ugo', 'Costa', 'portiere'),
  ('Cavese', 'Bruno', 'Greco', 'attaccante'),
  ('Cavese', 'Carlo', 'Bruno', 'difensore'),
  ('Cavese', 'Dario', 'Villa', 'centrocampista'),
  ('Cavese', 'Elio', 'Fontana', 'difensore'),
  ('Cavese', 'Franco', 'Moretti', 'portiere'),
  ('Nocerina', 'Guido', 'Neri', 'attaccante'),
  ('Nocerina', 'Ivo', 'Serra', 'difensore'),
  ('Nocerina', 'Lino', 'Galli', 'centrocampista'),
  ('Nocerina', 'Mauro', 'Testa', 'difensore'),
  ('Nocerina', 'Nino', 'Bellini', 'portiere')
) as c (squadra, nome, cognome, ruolo)
join public.squadra s on s.nome = c.squadra;

insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni)
select p.id, c.id, v.gol, v.ammonizioni
from (values
  ('Solofra', 'Rossi', 1, 0), ('Solofra', 'Ferrara', 1, 0), ('Solofra', 'Esposito', 0, 1),
  ('Sarnese', 'Romano', 1, 0), ('Sarnese', 'Gallo', 0, 1),
  ('Cavese', 'Greco', 1, 0), ('Cavese', 'Bruno', 0, 1),
  ('Nocerina', 'Neri', 1, 0), ('Nocerina', 'Serra', 0, 2)
) as v (squadra, cognome, gol, ammonizioni)
join public.squadra s on s.nome = v.squadra
join public.calciatore c on c.squadra_id = s.id and c.cognome = v.cognome
join public.partita p on p.numero_giornata = 13 and s.id in (p.squadra_casa_id, p.squadra_ospite_id);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('Irpinia1!', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('nome_utente', u.nome_utente, 'squadra_cuore_id', s.id), now(), now(),
  '', '', '', ''
from (values
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'mario.rossi92@fantad.local', 'mario.rossi92'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'luca.bianchi@fantad.local', 'luca_bianchi'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'anna.verdi@fantad.local', 'anna.verdi')
) as u (id, email, nome_utente)
join public.squadra s on s.nome = 'Solofra';

insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users
where id in ('f1111111-1111-1111-1111-111111111111', 'f2222222-2222-2222-2222-222222222222',
             'f3333333-3333-3333-3333-333333333333');

insert into public.lega (id, nome, girone_id, data_aggiornamento_classifica)
select 'ffffffff-0000-0000-0000-000000000001', 'Lega Irpinia', id, date_trunc('hour', now()) - interval '6 days'
from public.girone where nome = 'Girone I';

insert into public.regolamento (lega_id) values ('ffffffff-0000-0000-0000-000000000001');

insert into public.partecipazione (utente_id, lega_id, ruolo, punteggio_totale) values
  ('f1111111-1111-1111-1111-111111111111', 'ffffffff-0000-0000-0000-000000000001', 'presidente', 154.5),
  ('f2222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-000000000001', 'fanta_allenatore', 168.5),
  ('f3333333-3333-3333-3333-333333333333', 'ffffffff-0000-0000-0000-000000000001', 'fanta_allenatore', 161);

insert into public.giornata_di_lega (id, lega_id, numero, stato) values
  ('ffffffff-0000-0000-0000-000000000112', 'ffffffff-0000-0000-0000-000000000001', 12, 'conclusa'),
  ('ffffffff-0000-0000-0000-000000000113', 'ffffffff-0000-0000-0000-000000000001', 13, 'aperta');

insert into public.selezione (giornata_id, partita_id)
select 'ffffffff-0000-0000-0000-000000000113', p.id
from public.partita p
join public.squadra casa on casa.id = p.squadra_casa_id
where p.numero_giornata = 13 and casa.nome in ('Solofra', 'Cavese');

insert into public.scheda_di_giornata
  (lega_id, giornata_id, partecipazione_id, partita_id, stato,
   gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio)
select pa.lega_id, 'ffffffff-0000-0000-0000-000000000113', pa.id, p.id, 'salvata',
       v.gol_casa, v.gol_ospite, p.data_ora - interval '1 day'
from (values
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 2, 1),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 0, 0),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 1, 0),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 2, 0),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 2, 1),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 1, 1)
) as v (utente, casa, gol_casa, gol_ospite)
join public.partecipazione pa
  on pa.utente_id = v.utente and pa.lega_id = 'ffffffff-0000-0000-0000-000000000001'
join public.squadra casa on casa.nome = v.casa
join public.partita p on p.numero_giornata = 13 and p.squadra_casa_id = casa.id;

insert into public.schieramento (scheda_id, calciatore_id)
select sc.id, c.id
from (values
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 'Solofra', 'Rossi'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 'Solofra', 'Marino'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 'Solofra', 'Vitale'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 'Sarnese', 'Conti'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Solofra', 'Sarnese', 'Ricci'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 'Cavese', 'Villa'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 'Cavese', 'Fontana'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 'Cavese', 'Moretti'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 'Nocerina', 'Galli'),
  ('f1111111-1111-1111-1111-111111111111'::uuid, 'Cavese', 'Nocerina', 'Testa'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 'Solofra', 'Ferrara'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 'Solofra', 'Esposito'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 'Sarnese', 'Gallo'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 'Sarnese', 'Conti'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Solofra', 'Sarnese', 'Costa'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 'Cavese', 'Greco'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 'Cavese', 'Villa'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 'Nocerina', 'Serra'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 'Nocerina', 'Galli'),
  ('f2222222-2222-2222-2222-222222222222'::uuid, 'Cavese', 'Nocerina', 'Bellini'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 'Solofra', 'Rossi'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 'Solofra', 'Ferrara'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 'Solofra', 'Esposito'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 'Sarnese', 'Gallo'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Solofra', 'Sarnese', 'Costa'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 'Cavese', 'Villa'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 'Cavese', 'Fontana'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 'Cavese', 'Moretti'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 'Nocerina', 'Testa'),
  ('f3333333-3333-3333-3333-333333333333'::uuid, 'Cavese', 'Nocerina', 'Bellini')
) as v (utente, casa, squadra, cognome)
join public.partecipazione pa
  on pa.utente_id = v.utente and pa.lega_id = 'ffffffff-0000-0000-0000-000000000001'
join public.squadra casa on casa.nome = v.casa
join public.partita p on p.numero_giornata = 13 and p.squadra_casa_id = casa.id
join public.scheda_di_giornata sc on sc.partecipazione_id = pa.id and sc.partita_id = p.id
join public.squadra s on s.nome = v.squadra
join public.calciatore c on c.squadra_id = s.id and c.cognome = v.cognome;


-- ---------------------------------------------------------------------
-- Girone G (card US_FD_38): è il girone dei casi TC_2.1. Non ha squadre.
-- ---------------------------------------------------------------------
insert into public.girone (nome) values ('Girone G');
