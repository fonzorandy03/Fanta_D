-- Aggiornamento del listone dei calciatori (US_FD_28, FD-RF-28)
-- Si esegue con: npx supabase test db
--
-- Questi casi NON derivano dalla TCS, che non ha test case per FD-RF-28:
-- sono ricavati dal requisito FD-RF-28 e dalla descrizione dell'Amministratore
-- di Sistema nel RAD (gestione del listone, aggiunta nuovi acquisti), con le
-- scelte della card: listone fornito dall'Amministratore, stesso calciatore
-- riconosciuto da nome e cognome, solo aggiunte e aggiornamenti.

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------
-- Dati di prova (spariscono con il rollback finale)
-- ---------------------------------------------------------------
insert into public.girone (nome) values ('Girone Listone');
insert into public.squadra (nome, citta, girone_id)
select s.nome, s.citta, g.id
from public.girone g
cross join (values ('Listone Angri', 'Angri'), ('Listone Solofra', 'Solofra')) as s (nome, citta)
where g.nome = 'Girone Listone';

insert into public.calciatore (nome, cognome, ruolo, squadra_id) values
  ('Ciro', 'Listonetest', 'attaccante', (select id from public.squadra where nome = 'Listone Angri')),
  ('Gennaro', 'Fermotest', 'portiere', (select id from public.squadra where nome = 'Listone Angri')),
  ('Omonimo', 'Doppiotest', 'difensore', (select id from public.squadra where nome = 'Listone Angri')),
  ('Omonimo', 'Doppiotest', 'difensore', (select id from public.squadra where nome = 'Listone Solofra'));

insert into auth.users (id, email, raw_user_meta_data)
select u.id, u.email, jsonb_build_object('nome_utente', u.nome, 'squadra_cuore_id', s.id)
from (values
  ('a8111111-1111-1111-1111-111111111111'::uuid, 'utente.listone@test.it', 'utente_listone'),
  ('a8444444-4444-4444-4444-444444444444'::uuid, 'admin.listone@test.it', 'admin_listone')
) as u (id, email, nome)
join public.squadra s on s.nome = 'Listone Angri';
update public.utente set tipo_account = 'amministratore'
where id = 'a8444444-4444-4444-4444-444444444444';

-- calciatori di prova come "Ciro Listonetest attaccante Listone Angri"
create function pg_temp.calciatori() returns text[]
language sql as $$
  select array_agg(c.nome || ' ' || c.cognome || ' ' || c.ruolo || ' ' || s.nome
                   order by c.cognome, c.nome, s.nome)
  from public.calciatore c join public.squadra s on s.id = c.squadra_id
  where s.nome like 'Listone %'
$$;
grant execute on function pg_temp.calciatori() to authenticated;

select has_function('public', 'aggiorna_listone', array['jsonb'],
  'esiste la funzione aggiorna_listone(jsonb)');

-- ---------------------------------------------------------------
-- Chi non è amministratore
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '';

select throws_ok(
  $$select public.aggiorna_listone('[{"nome": "Ugo", "cognome": "Anontest", "ruolo": "portiere", "squadra": "Listone Angri"}]')$$,
  '42501', null, 'chi non è autenticato NON aggiorna il listone');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a8111111-1111-1111-1111-111111111111"}';

select throws_ok(
  $$select public.aggiorna_listone('[{"nome": "Ugo", "cognome": "Utentetest", "ruolo": "portiere", "squadra": "Listone Angri"}]')$$,
  '42501', 'Solo l''Amministratore di Sistema può aggiornare il listone',
  'un utente standard NON aggiorna il listone');

-- ---------------------------------------------------------------
-- L'Amministratore
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a8444444-4444-4444-4444-444444444444"}';

select is(
  public.aggiorna_listone($$[
    {"riga": 1, "nome": "Ciro", "cognome": "Listonetest", "ruolo": "attaccante", "squadra": "Listone Solofra"},
    {"riga": 2, "nome": "Gennaro", "cognome": "Fermotest", "ruolo": "portiere", "squadra": "Listone Angri"},
    {"riga": 3, "nome": "Pasquale", "cognome": "Nuovotest", "ruolo": "Centrocampista", "squadra": "listone angri"}
  ]$$),
  '{"aggiunti": 1, "aggiornati": 1, "invariati": 1}'::jsonb,
  'l''Amministratore aggiunge un nuovo acquisto, aggiorna un trasferimento e lascia invariato chi non cambia');

select is(pg_temp.calciatori(), array[
  'Omonimo Doppiotest difensore Listone Angri',
  'Omonimo Doppiotest difensore Listone Solofra',
  'Gennaro Fermotest portiere Listone Angri',
  'Ciro Listonetest attaccante Listone Solofra',
  'Pasquale Nuovotest centrocampista Listone Angri'
], 'il trasferito è nella nuova squadra, il nuovo acquisto ha ruolo e squadra del listone');

select is(
  public.aggiorna_listone($$[
    {"riga": 1, "nome": "Ciro", "cognome": "Listonetest", "ruolo": "attaccante", "squadra": "Listone Solofra"},
    {"riga": 2, "nome": "Gennaro", "cognome": "Fermotest", "ruolo": "portiere", "squadra": "Listone Angri"},
    {"riga": 3, "nome": "Pasquale", "cognome": "Nuovotest", "ruolo": "centrocampista", "squadra": "Listone Angri"}
  ]$$),
  '{"aggiunti": 0, "aggiornati": 0, "invariati": 3}'::jsonb,
  'lo stesso listone caricato di nuovo non cambia nulla');

select is(
  public.aggiorna_listone('[{"nome": "CIRO", "cognome": "listonetest", "ruolo": "difensore", "squadra": "Listone Solofra"}]'),
  '{"aggiunti": 0, "aggiornati": 1, "invariati": 0}'::jsonb,
  'nome e cognome si riconoscono senza distinzione tra maiuscole e minuscole; la grafia segue il listone');

select is(
  (select count(*) from public.calciatore where cognome = 'Fermotest'), 1::bigint,
  'un calciatore assente dal nuovo listone NON viene eliminato');

-- ---------------------------------------------------------------
-- Listone non valido: nessun calciatore cambia
-- ---------------------------------------------------------------
select throws_ok($$select public.aggiorna_listone('[]')$$,
  '22023', 'Il listone è vuoto', 'un listone vuoto è rifiutato');

select throws_ok($$select public.aggiorna_listone(null)$$,
  '22023', 'Il listone è vuoto', 'un listone mancante è rifiutato');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 4, "nome": "", "cognome": "Vuototest", "ruolo": "portiere", "squadra": "Listone Angri"}]')$$,
  '22023', 'Riga 4: nome e cognome devono avere da 1 a 50 caratteri', 'il nome vuoto è rifiutato');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 2, "nome": "Ugo", "cognome": "Ruolotest", "ruolo": "ala", "squadra": "Listone Angri"}]')$$,
  '22023', 'Riga 2: il ruolo deve essere portiere, difensore, centrocampista o attaccante',
  'un ruolo che non esiste è rifiutato');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 7, "nome": "Ugo", "cognome": "Squadratest", "ruolo": "portiere", "squadra": "Inesistente FC"}]')$$,
  '22023', 'Riga 7: la squadra «Inesistente FC» non esiste', 'una squadra che non esiste è rifiutata');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 1, "nome": "Ugo", "cognome": "Bistest", "ruolo": "portiere", "squadra": "Listone Angri"},
                                    {"riga": 5, "nome": "ugo", "cognome": "BISTEST", "ruolo": "difensore", "squadra": "Listone Solofra"}]')$$,
  '22023', 'Riga 5: il calciatore ugo BISTEST è già presente nel listone alla riga 1',
  'lo stesso calciatore due volte nel listone è rifiutato');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 3, "nome": "Omonimo", "cognome": "Doppiotest", "ruolo": "attaccante", "squadra": "Listone Angri"}]')$$,
  '22023', 'Riga 3: nel sistema ci sono più calciatori di nome Omonimo Doppiotest',
  'un nome che indica due calciatori già registrati è rifiutato');

select throws_ok(
  $$select public.aggiorna_listone('[{"riga": 1, "nome": "Ciro", "cognome": "Listonetest", "ruolo": "portiere", "squadra": "Listone Angri"},
                                    {"riga": 2, "nome": "Tutto", "cognome": "Oniente", "ruolo": "portiere", "squadra": "Inesistente FC"}]')$$,
  '22023', null, 'una riga non valida dopo una valida blocca tutto il listone');

select is(pg_temp.calciatori(), array[
  'Omonimo Doppiotest difensore Listone Angri',
  'Omonimo Doppiotest difensore Listone Solofra',
  'Gennaro Fermotest portiere Listone Angri',
  'CIRO listonetest difensore Listone Solofra',
  'Pasquale Nuovotest centrocampista Listone Angri'
], 'dopo i listoni rifiutati i calciatori sono quelli di prima: tutto o niente');

-- ---------------------------------------------------------------
-- Calciatore con prestazioni registrate: si aggiorna, non si perde
-- ---------------------------------------------------------------
reset role;
insert into public.partita (numero_giornata, data_ora, squadra_casa_id, squadra_ospite_id) values
  (30, now() + interval '3 days', (select id from public.squadra where nome = 'Listone Angri'), (select id from public.squadra where nome = 'Listone Solofra'));
insert into public.prestazione (partita_id, calciatore_id, gol, ammonizioni) values
  ((select id from public.partita where numero_giornata = 30 and squadra_casa_id = (select id from public.squadra where nome = 'Listone Angri')),
   (select id from public.calciatore where cognome = 'Fermotest'), 0, 1);

set local role authenticated;
set local request.jwt.claims = '{"sub": "a8444444-4444-4444-4444-444444444444"}';

select is(
  public.aggiorna_listone('[{"nome": "Gennaro", "cognome": "Fermotest", "ruolo": "portiere", "squadra": "Listone Solofra"}]'),
  '{"aggiunti": 0, "aggiornati": 1, "invariati": 0}'::jsonb,
  'un calciatore con prestazioni registrate si trasferisce senza errori');

reset role;

select is(
  (select count(*) from public.prestazione pr
   join public.calciatore c on c.id = pr.calciatore_id
   where c.cognome = 'Fermotest'), 1::bigint,
  'le prestazioni del calciatore trasferito restano collegate a lui');

select * from finish();
rollback;
