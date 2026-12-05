-- =====================================================================
-- FantaD - Creazione delle tabelle del database (card TK_FD_25)
-- Schema ricavato dallo schema ER del team (card TK_FD_24).
--
-- Contenuto:
--   1. Tabelle con chiavi, relazioni e vincoli
--   2. Vista della classifica
--   3. Funzioni di supporto per i permessi e per la creazione della lega
--   4. Invito per email con la funzione invia_invito
--   5. Creazione automatica del profilo alla registrazione
--   6. Row Level Security: chi può leggere e modificare cosa
--
-- I test pgTAP sono in supabase/tests/database (comando: supabase test db).
--
-- Le regole che coinvolgono più tabelle (5 calciatori per scheda, scheda
-- chiusa all'inizio della partita, calcolo dei punteggi, inviti scaduti)
-- vanno nelle migrazioni successive.
-- =====================================================================


-- =====================================================================
-- 1. TABELLE
-- Ordine di creazione: una chiave esterna può puntare solo a una tabella
-- che esiste già.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Dati sportivi della Serie D
-- ---------------------------------------------------------------------

create table public.girone (
  id   smallint generated always as identity primary key,
  nome varchar(20) not null unique
);

create table public.squadra (
  id        integer generated always as identity primary key,
  nome      varchar(60) not null unique,
  citta     varchar(60) not null,
  girone_id smallint not null references public.girone(id) on delete restrict
);

-- Profilo dell'utente. Email e password sono gestite da Supabase Auth
-- (auth.users): qui c'è solo il profilo, con lo stesso id.
create table public.utente (
  id                 uuid primary key references auth.users(id) on delete cascade,
  nome_utente        varchar(20) not null
                     check (nome_utente ~ '^[A-Za-z0-9._]{3,20}$'),
  email              varchar(100) not null
                     check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  tipo_account       text not null default 'standard'
                     check (tipo_account in ('standard', 'amministratore')),
  -- Tifo: Utente (1,1), la squadra del cuore è obbligatoria
  squadra_cuore_id   integer not null references public.squadra(id) on delete restrict,
  data_registrazione timestamptz not null default now()
);

-- Nome utente ed email unici senza distinzione tra maiuscole e minuscole
create unique index utente_nome_utente_unico on public.utente (lower(nome_utente));
create unique index utente_email_unica on public.utente (lower(email));

create table public.calciatore (
  id         integer generated always as identity primary key,
  nome       varchar(50) not null,
  cognome    varchar(50) not null,
  ruolo      text not null
             check (ruolo in ('portiere', 'difensore', 'centrocampista', 'attaccante')),
  squadra_id integer not null references public.squadra(id) on delete restrict
);

create table public.partita (
  id                      integer generated always as identity primary key,
  numero_giornata         smallint not null check (numero_giornata between 1 and 38),
  data_ora                timestamptz not null,
  squadra_casa_id         integer not null references public.squadra(id),
  squadra_ospite_id       integer not null references public.squadra(id),
  gol_casa                smallint check (gol_casa >= 0),
  gol_ospite              smallint check (gol_ospite >= 0),
  stato                   text not null default 'programmata'
                          check (stato in ('programmata', 'in_corso', 'conclusa')),
  statistiche_disponibili boolean not null default false,
  check (squadra_casa_id <> squadra_ospite_id),
  check (stato <> 'conclusa' or (gol_casa is not null and gol_ospite is not null)),
  unique (numero_giornata, squadra_casa_id)
);

-- Gol e ammonizioni di un calciatore in una partita (associazione Prestazione: Calciatore (0,n) - Partita (0,n))
create table public.prestazione (
  partita_id    integer not null references public.partita(id) on delete cascade,
  calciatore_id integer not null references public.calciatore(id) on delete restrict,
  gol           smallint not null default 0 check (gol >= 0),
  ammonizioni   smallint not null default 0 check (ammonizioni between 0 and 2),
  primary key (partita_id, calciatore_id)
);

-- ---------------------------------------------------------------------
-- Leghe
-- ---------------------------------------------------------------------

create table public.lega (
  id                            uuid primary key default gen_random_uuid(),
  nome                          varchar(30) not null
                                check (nome ~ '^[A-Za-zÀ-ÿ0-9 ''’-]{3,30}$'),
  data_creazione                timestamptz not null default now(),
  girone_id                     smallint not null references public.girone(id) on delete restrict,
  data_aggiornamento_classifica timestamptz
);

-- Una riga per lega (composizione Adotta)
create table public.regolamento (
  lega_id                 uuid primary key references public.lega(id) on delete cascade,
  bonus_gol               numeric(3,1) not null default 3
                          check (bonus_gol between 0.5 and 6
                                 and bonus_gol * 2 = trunc(bonus_gol * 2)),
  malus_ammonizione       numeric(3,1) not null default -0.5
                          check (malus_ammonizione between -5 and 0
                                 and malus_ammonizione * 2 = trunc(malus_ammonizione * 2)),
  bonus_pronostico_esatto numeric(3,1) not null default 5
                          check (bonus_pronostico_esatto between 0.5 and 10
                                 and bonus_pronostico_esatto * 2 = trunc(bonus_pronostico_esatto * 2))
);

create table public.partecipazione (
  id               uuid primary key default gen_random_uuid(),
  utente_id        uuid not null references public.utente(id) on delete cascade,
  lega_id          uuid not null references public.lega(id) on delete cascade,
  ruolo            text not null check (ruolo in ('presidente', 'fanta_allenatore')),
  nome_squadra     varchar(30),
  punteggio_totale numeric(5,1) not null default 0
                   check (punteggio_totale between -100 and 2000
                          and punteggio_totale * 2 = trunc(punteggio_totale * 2)),
  data_adesione    timestamptz not null default now(),
  unique (utente_id, lega_id),
  unique (id, lega_id)          -- serve alla chiave esterna doppia della scheda
);

-- Un solo Presidente per lega
create unique index partecipazione_un_presidente
  on public.partecipazione (lega_id) where ruolo = 'presidente';

create table public.invito (
  id                 uuid primary key default gen_random_uuid(),
  lega_id            uuid not null references public.lega(id) on delete cascade,
  destinatario_id    uuid not null references public.utente(id) on delete cascade,
  email_destinatario varchar(100) not null
                     check (email_destinatario ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  data_invio         timestamptz not null default now(),
  stato              text not null default 'inviato'
                     check (stato in ('inviato', 'accettato', 'rifiutato', 'scaduto', 'annullato'))
);

-- Un solo invito in attesa per utente e lega
create unique index invito_uno_in_attesa
  on public.invito (lega_id, destinatario_id) where stato = 'inviato';

-- ---------------------------------------------------------------------
-- Giornate e schede
-- ---------------------------------------------------------------------

create table public.giornata_di_lega (
  id      uuid primary key default gen_random_uuid(),
  lega_id uuid not null references public.lega(id) on delete cascade,
  numero  smallint not null check (numero between 1 and 38),
  stato   text not null default 'aperta'
          check (stato in ('aperta', 'in_corso', 'pronta_per_il_calcolo', 'calcolata', 'conclusa')),
  unique (lega_id, numero),
  unique (id, lega_id)          -- serve alla chiave esterna doppia della scheda
);

-- Partite scelte per una giornata di lega (associazione Selezione: GiornataDiLega (1,n) - Partita (0,n))
create table public.selezione (
  giornata_id uuid not null references public.giornata_di_lega(id) on delete cascade,
  partita_id  integer not null references public.partita(id) on delete restrict,
  primary key (giornata_id, partita_id)
);

-- Il Pronostico è incluso nelle colonne gol_casa_pronostico e gol_ospite_pronostico.
-- Le tre chiavi esterne doppie seguono il flusso: il Presidente seleziona le
-- partite della giornata, il sistema genera una scheda per ogni partecipante e
-- ogni partita selezionata. Una scheda esiste quindi solo per una partita
-- selezionata nella sua giornata e per un partecipante della stessa lega.
create table public.scheda_di_giornata (
  id                    uuid primary key default gen_random_uuid(),
  lega_id               uuid not null,
  giornata_id           uuid not null,
  partecipazione_id     uuid not null,
  partita_id            integer not null,
  stato                 text not null default 'da_compilare'
                        check (stato in ('da_compilare', 'salvata', 'chiusa')),
  gol_casa_pronostico   smallint check (gol_casa_pronostico between 0 and 20),
  gol_ospite_pronostico smallint check (gol_ospite_pronostico between 0 and 20),
  punteggio             numeric(5,1),
  data_salvataggio      timestamptz,
  unique (giornata_id, partecipazione_id, partita_id),
  -- Generazione: la giornata è della stessa lega della scheda
  foreign key (giornata_id, lega_id)
    references public.giornata_di_lega (id, lega_id) on delete cascade,
  -- Compilazione: il partecipante è della stessa lega della scheda
  foreign key (partecipazione_id, lega_id)
    references public.partecipazione (id, lega_id) on delete cascade,
  -- Pertinenza: la partita è tra quelle selezionate nella giornata (Selezione)
  foreign key (giornata_id, partita_id)
    references public.selezione (giornata_id, partita_id) on delete cascade,
  -- pronostico completo o assente
  check ((gol_casa_pronostico is null) = (gol_ospite_pronostico is null)),
  -- una scheda salvata ha sempre il pronostico
  check (stato <> 'salvata' or gol_casa_pronostico is not null)
);

-- Calciatori schierati in una scheda (associazione Schieramento: Scheda (0,5) - Calciatore (0,n))
create table public.schieramento (
  scheda_id     uuid not null references public.scheda_di_giornata(id) on delete cascade,
  calciatore_id integer not null references public.calciatore(id) on delete restrict,
  primary key (scheda_id, calciatore_id)
);

-- ---------------------------------------------------------------------
-- Notifiche e segnalazioni
-- ---------------------------------------------------------------------

create table public.notifica (
  id         uuid primary key default gen_random_uuid(),
  utente_id  uuid not null references public.utente(id) on delete cascade,
  messaggio  varchar(300) not null,
  data_invio timestamptz not null default now(),
  letta      boolean not null default false
);

create table public.segnalazione (
  id          uuid primary key default gen_random_uuid(),
  -- Invio: Segnalazione (1,1), l'autore è obbligatorio
  utente_id   uuid not null references public.utente(id) on delete cascade,
  descrizione varchar(1000) not null check (length(descrizione) >= 1),
  data_invio  timestamptz not null default now(),
  stato       text not null default 'aperta'
              check (stato in ('aperta', 'in_lavorazione', 'risolta'))
);

-- ---------------------------------------------------------------------
-- Indici sulle chiavi esterne usate più spesso nelle ricerche
-- ---------------------------------------------------------------------

create index squadra_girone_idx              on public.squadra (girone_id);
create index calciatore_squadra_idx          on public.calciatore (squadra_id);
create index partita_squadra_casa_idx        on public.partita (squadra_casa_id);
create index partita_squadra_ospite_idx      on public.partita (squadra_ospite_id);
create index prestazione_calciatore_idx      on public.prestazione (calciatore_id);
create index lega_girone_idx                 on public.lega (girone_id);
create index partecipazione_lega_idx         on public.partecipazione (lega_id);
create index invito_destinatario_idx         on public.invito (destinatario_id);
create index selezione_partita_idx    on public.selezione (partita_id);
create index scheda_partecipazione_idx       on public.scheda_di_giornata (partecipazione_id);
create index scheda_lega_idx                 on public.scheda_di_giornata (lega_id);
create index scheda_selezione_idx            on public.scheda_di_giornata (giornata_id, partita_id);
create index schieramento_calciatore_idx on public.schieramento (calciatore_id);
create index notifica_utente_idx             on public.notifica (utente_id);
create index segnalazione_utente_idx         on public.segnalazione (utente_id);


-- =====================================================================
-- 2. FUNZIONI DI SUPPORTO PER I PERMESSI
-- security definer: leggono partecipazione e utente senza passare dalla
-- RLS, così le policy non si richiamano a vicenda all'infinito.
-- =====================================================================

create function public.e_amministratore()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.utente
    where id = (select auth.uid()) and tipo_account = 'amministratore'
  );
$$;

create function public.e_partecipante(p_lega_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.partecipazione
    where lega_id = p_lega_id and utente_id = (select auth.uid())
  );
$$;

create function public.e_presidente(p_lega_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.partecipazione
    where lega_id = p_lega_id and utente_id = (select auth.uid()) and ruolo = 'presidente'
  );
$$;


-- =====================================================================
-- 3. VISTA DELLA CLASSIFICA (ClassificaDiLega)
-- Mostra i nomi utente degli altri partecipanti, che la RLS di utente
-- nasconde: per questo filtra da sola sulle leghe dell'utente.
-- =====================================================================

create view public.classifica_di_lega as
select
  p.lega_id,
  rank() over (partition by p.lega_id order by p.punteggio_totale desc)::integer as posizione,
  p.utente_id,
  u.nome_utente,
  p.nome_squadra,
  p.punteggio_totale
from public.partecipazione p
join public.utente u on u.id = p.utente_id
where public.e_partecipante(p.lega_id) or public.e_amministratore();


-- =====================================================================
-- 4. CREAZIONE DELLA LEGA (UC-FD-01)
-- Salva insieme lega, regolamento e partecipazione del Presidente: se un
-- controllo fallisce non viene salvato niente.
-- =====================================================================

create function public.crea_lega(
  p_nome                    varchar,
  p_girone_id               smallint,
  p_bonus_gol               numeric default 3,
  p_malus_ammonizione       numeric default -0.5,
  p_bonus_pronostico_esatto numeric default 5
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_utente uuid := (select auth.uid());
  v_lega   uuid;
begin
  if v_utente is null then
    raise exception 'Utente non autenticato';
  end if;

  insert into public.lega (nome, girone_id)
  values (p_nome, p_girone_id)
  returning id into v_lega;

  insert into public.regolamento (lega_id, bonus_gol, malus_ammonizione, bonus_pronostico_esatto)
  values (v_lega, p_bonus_gol, p_malus_ammonizione, p_bonus_pronostico_esatto);

  insert into public.partecipazione (utente_id, lega_id, ruolo)
  values (v_utente, v_lega, 'presidente');

  return v_lega;
end;
$$;

revoke execute on function public.crea_lega(varchar, smallint, numeric, numeric, numeric) from public, anon;
grant execute on function public.crea_lega(varchar, smallint, numeric, numeric, numeric) to authenticated;


-- =====================================================================
-- 5. INVITO PER EMAIL (FD-RF-20)
-- Il Presidente conosce solo l'email di chi vuole invitare e la RLS gli
-- nasconde gli altri utenti: la funzione trova il destinatario dall'email
-- e salva l'invito con id ed email coerenti. L'email con il link viene
-- poi inviata da una Edge Function.
-- Dall'app: supabase.rpc('invia_invito', { p_lega_id, p_email })
-- =====================================================================

create function public.invia_invito(p_lega_id uuid, p_email varchar)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_mittente     uuid := (select auth.uid());
  v_destinatario public.utente%rowtype;
  v_invito       uuid;
begin
  if v_mittente is null then
    raise exception 'Utente non autenticato';
  end if;

  if not exists (
    select 1 from public.partecipazione
    where lega_id = p_lega_id and utente_id = v_mittente and ruolo = 'presidente'
  ) then
    raise exception 'Solo il Presidente della lega può invitare';
  end if;

  select * into v_destinatario
  from public.utente
  where lower(email) = lower(trim(p_email));

  if not found then
    raise exception 'Nessun utente registrato con questa email';
  end if;

  if v_destinatario.id = v_mittente then
    raise exception 'Non puoi invitare te stesso';
  end if;

  if exists (
    select 1 from public.partecipazione
    where lega_id = p_lega_id and utente_id = v_destinatario.id
  ) then
    raise exception 'L''utente partecipa già alla lega';
  end if;

  if exists (
    select 1 from public.invito
    where lega_id = p_lega_id and destinatario_id = v_destinatario.id and stato = 'inviato'
  ) then
    raise exception 'C''è già un invito in attesa per questo utente';
  end if;

  insert into public.invito (lega_id, destinatario_id, email_destinatario)
  values (p_lega_id, v_destinatario.id, v_destinatario.email)
  returning id into v_invito;

  return v_invito;
end;
$$;

revoke execute on function public.invia_invito(uuid, varchar) from public, anon;
grant execute on function public.invia_invito(uuid, varchar) to authenticated;

-- Anche fuori dalla funzione (per esempio dal service_role) l'email
-- dell'invito deve essere quella del destinatario.
create function public.controlla_email_invito()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.utente
    where id = new.destinatario_id and lower(email) = lower(new.email_destinatario)
  ) then
    raise exception 'L''email dell''invito non corrisponde al destinatario';
  end if;
  return new;
end;
$$;

create trigger prima_di_salvare_invito
  before insert or update of destinatario_id, email_destinatario on public.invito
  for each row execute function public.controlla_email_invito();


-- =====================================================================
-- 6. PROFILO CREATO ALLA REGISTRAZIONE
-- L'app passa nome utente e squadra del cuore nella registrazione:
--   supabase.auth.signUp({ email, password,
--     options: { data: { nome_utente, squadra_cuore_id } } })
-- Senza uno dei due la registrazione viene rifiutata.
-- =====================================================================

create function public.crea_profilo_utente()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.utente (id, nome_utente, email, squadra_cuore_id)
  values (
    new.id,
    new.raw_user_meta_data ->> 'nome_utente',
    new.email,
    (new.raw_user_meta_data ->> 'squadra_cuore_id')::integer
  );
  return new;
end;
$$;

create trigger alla_registrazione_crea_profilo
  after insert on auth.users
  for each row execute function public.crea_profilo_utente();


-- =====================================================================
-- 7. SOLO IL PRESIDENTE MODIFICA I PUNTI IN CLASSIFICA (UC-FD-08)
-- Il partecipante può cambiare il nome della sua squadra, non i punti.
-- =====================================================================

create function public.controlla_modifica_partecipazione()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.punteggio_totale is distinct from old.punteggio_totale
     and (select auth.uid()) is not null
     and not public.e_presidente(old.lega_id) then
    raise exception 'Solo il Presidente di Lega può modificare i punti';
  end if;
  return new;
end;
$$;

create trigger prima_di_modificare_partecipazione
  before update on public.partecipazione
  for each row execute function public.controlla_modifica_partecipazione();


-- =====================================================================
-- 8. ROW LEVEL SECURITY
-- Attiva su tutte le tabelle: senza una policy che lo permetta, nessuno
-- legge o modifica niente. Le funzioni server con la chiave service_role
-- non sono soggette alla RLS (la chiave non va mai nell'app).
-- =====================================================================

alter table public.girone             enable row level security;
alter table public.squadra            enable row level security;
alter table public.utente             enable row level security;
alter table public.calciatore         enable row level security;
alter table public.partita            enable row level security;
alter table public.prestazione        enable row level security;
alter table public.lega               enable row level security;
alter table public.regolamento        enable row level security;
alter table public.partecipazione     enable row level security;
alter table public.invito             enable row level security;
alter table public.giornata_di_lega   enable row level security;
alter table public.selezione   enable row level security;
alter table public.scheda_di_giornata enable row level security;
alter table public.schieramento  enable row level security;
alter table public.notifica           enable row level security;
alter table public.segnalazione       enable row level security;

-- Gli utenti non autenticati non accedono a nessun dato
revoke all on all tables in schema public from anon;

-- Colonne modificabili dagli utenti: tutte le altre si cambiano solo
-- dalle funzioni del sistema.
revoke update on public.utente, public.partecipazione, public.invito,
                 public.scheda_di_giornata, public.notifica, public.segnalazione
  from authenticated;
grant update (nome_utente, squadra_cuore_id)        on public.utente             to authenticated;
grant update (nome_squadra, punteggio_totale)       on public.partecipazione     to authenticated;
grant update (stato)                                on public.invito             to authenticated;
grant update (stato, gol_casa_pronostico, gol_ospite_pronostico, data_salvataggio)
                                                    on public.scheda_di_giornata to authenticated;
grant update (letta)                                on public.notifica           to authenticated;
grant update (stato)                                on public.segnalazione       to authenticated;

-- ---------------------------------------------------------------------
-- utente
-- ---------------------------------------------------------------------
create policy "utente: legge il proprio profilo"
  on public.utente for select to authenticated
  using (id = (select auth.uid()) or (select public.e_amministratore()));

create policy "utente: modifica il proprio profilo"
  on public.utente for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Eliminazione di un account (FD-RF-16): non si fa da questa tabella ma
-- su Supabase Auth, da una Edge Function con la chiave service_role:
--   supabaseAdmin.auth.admin.deleteUser(id)
-- La Edge Function controlla prima che chi la chiama sia amministratore
-- (rpc('e_amministratore')). Il cascade su auth.users elimina il profilo
-- e, a seguire, partecipazioni, schede, inviti, notifiche e segnalazioni.
revoke delete on public.utente from authenticated;

-- ---------------------------------------------------------------------
-- Dati sportivi: tutti leggono, solo l'amministratore modifica
-- ---------------------------------------------------------------------
create policy "girone: lettura"       on public.girone      for select to authenticated using (true);
create policy "squadra: lettura"      on public.squadra     for select to authenticated using (true);
create policy "calciatore: lettura"   on public.calciatore  for select to authenticated using (true);
create policy "partita: lettura"      on public.partita     for select to authenticated using (true);
create policy "prestazione: lettura"  on public.prestazione for select to authenticated using (true);

create policy "girone: amministratore"      on public.girone      for all to authenticated
  using ((select public.e_amministratore())) with check ((select public.e_amministratore()));
create policy "squadra: amministratore"     on public.squadra     for all to authenticated
  using ((select public.e_amministratore())) with check ((select public.e_amministratore()));
create policy "calciatore: amministratore"  on public.calciatore  for all to authenticated
  using ((select public.e_amministratore())) with check ((select public.e_amministratore()));
create policy "partita: amministratore"     on public.partita     for all to authenticated
  using ((select public.e_amministratore())) with check ((select public.e_amministratore()));
create policy "prestazione: amministratore" on public.prestazione for all to authenticated
  using ((select public.e_amministratore())) with check ((select public.e_amministratore()));

-- ---------------------------------------------------------------------
-- lega (si crea solo con la funzione crea_lega)
-- ---------------------------------------------------------------------
create policy "lega: partecipanti e invitati leggono"
  on public.lega for select to authenticated
  using (
    public.e_partecipante(id)
    or exists (
      select 1 from public.invito i
      where i.lega_id = lega.id
        and i.destinatario_id = (select auth.uid())
        and i.stato = 'inviato'
    )
    or (select public.e_amministratore())
  );

create policy "lega: il presidente modifica"
  on public.lega for update to authenticated
  using (public.e_presidente(id))
  with check (public.e_presidente(id));

create policy "lega: l'amministratore elimina"
  on public.lega for delete to authenticated
  using ((select public.e_amministratore()));

-- ---------------------------------------------------------------------
-- regolamento
-- ---------------------------------------------------------------------
create policy "regolamento: i partecipanti leggono"
  on public.regolamento for select to authenticated
  using (public.e_partecipante(lega_id));

create policy "regolamento: il presidente modifica"
  on public.regolamento for update to authenticated
  using (public.e_presidente(lega_id))
  with check (public.e_presidente(lega_id));

-- ---------------------------------------------------------------------
-- partecipazione
-- ---------------------------------------------------------------------
create policy "partecipazione: i partecipanti della lega leggono"
  on public.partecipazione for select to authenticated
  using (public.e_partecipante(lega_id));

create policy "partecipazione: il presidente aggiunge fanta-allenatori"
  on public.partecipazione for insert to authenticated
  with check (public.e_presidente(lega_id) and ruolo = 'fanta_allenatore');

create policy "partecipazione: presidente o partecipante modificano"
  on public.partecipazione for update to authenticated
  using (public.e_presidente(lega_id) or utente_id = (select auth.uid()))
  with check (public.e_presidente(lega_id) or utente_id = (select auth.uid()));

-- Il Presidente non può rimuovere sé stesso (UC-FD-06)
create policy "partecipazione: il presidente rimuove i fanta-allenatori"
  on public.partecipazione for delete to authenticated
  using (public.e_presidente(lega_id) and ruolo <> 'presidente');

-- ---------------------------------------------------------------------
-- invito
-- ---------------------------------------------------------------------
create policy "invito: presidente e destinatario leggono"
  on public.invito for select to authenticated
  using (public.e_presidente(lega_id) or destinatario_id = (select auth.uid()));

-- Gli inviti si creano solo con la funzione invia_invito
revoke insert on public.invito from authenticated;

create policy "invito: il destinatario risponde"
  on public.invito for update to authenticated
  using (destinatario_id = (select auth.uid()) and stato = 'inviato')
  with check (destinatario_id = (select auth.uid()) and stato in ('accettato', 'rifiutato'));

create policy "invito: il presidente annulla o rifiuta"
  on public.invito for update to authenticated
  using (public.e_presidente(lega_id))
  with check (public.e_presidente(lega_id) and stato in ('annullato', 'rifiutato'));

-- ---------------------------------------------------------------------
-- giornata_di_lega e selezione
-- ---------------------------------------------------------------------
create policy "giornata: i partecipanti leggono"
  on public.giornata_di_lega for select to authenticated
  using (public.e_partecipante(lega_id));

create policy "giornata: il presidente gestisce"
  on public.giornata_di_lega for all to authenticated
  using (public.e_presidente(lega_id))
  with check (public.e_presidente(lega_id));

create policy "selezione: i partecipanti leggono"
  on public.selezione for select to authenticated
  using (exists (
    select 1 from public.giornata_di_lega g
    where g.id = giornata_id and public.e_partecipante(g.lega_id)
  ));

create policy "selezione: il presidente gestisce"
  on public.selezione for all to authenticated
  using (exists (
    select 1 from public.giornata_di_lega g
    where g.id = giornata_id and public.e_presidente(g.lega_id)
  ))
  with check (exists (
    select 1 from public.giornata_di_lega g
    where g.id = giornata_id and public.e_presidente(g.lega_id)
  ));

-- ---------------------------------------------------------------------
-- scheda_di_giornata e schieramento
-- Le schede sono create e valutate dalle funzioni del sistema.
-- ---------------------------------------------------------------------
create policy "scheda: proprietario e presidente leggono"
  on public.scheda_di_giornata for select to authenticated
  using (
    exists (select 1 from public.partecipazione p
            where p.id = partecipazione_id and p.utente_id = (select auth.uid()))
    or public.e_presidente(lega_id)
    or (public.e_partecipante(lega_id)
        and exists (select 1 from public.giornata_di_lega g
                    where g.id = giornata_id and g.stato = 'conclusa'))
  );

create policy "scheda: il proprietario compila finché non è chiusa"
  on public.scheda_di_giornata for update to authenticated
  using (
    stato <> 'chiusa'
    and exists (select 1 from public.partecipazione p
                where p.id = partecipazione_id and p.utente_id = (select auth.uid()))
  )
  with check (
    stato <> 'chiusa'
    and exists (select 1 from public.partecipazione p
                where p.id = partecipazione_id and p.utente_id = (select auth.uid()))
  );

create policy "schieramento: chi vede la scheda vede i calciatori"
  on public.schieramento for select to authenticated
  using (exists (select 1 from public.scheda_di_giornata s where s.id = scheda_id));

create policy "schieramento: il proprietario schiera"
  on public.schieramento for insert to authenticated
  with check (exists (
    select 1
    from public.scheda_di_giornata s
    join public.partecipazione p on p.id = s.partecipazione_id
    where s.id = scheda_id and s.stato <> 'chiusa' and p.utente_id = (select auth.uid())
  ));

create policy "schieramento: il proprietario toglie"
  on public.schieramento for delete to authenticated
  using (exists (
    select 1
    from public.scheda_di_giornata s
    join public.partecipazione p on p.id = s.partecipazione_id
    where s.id = scheda_id and s.stato <> 'chiusa' and p.utente_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------
-- notifica
-- ---------------------------------------------------------------------
create policy "notifica: il destinatario legge"
  on public.notifica for select to authenticated
  using (utente_id = (select auth.uid()));

create policy "notifica: il destinatario la segna come letta"
  on public.notifica for update to authenticated
  using (utente_id = (select auth.uid()))
  with check (utente_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- segnalazione
-- ---------------------------------------------------------------------
create policy "segnalazione: l'utente invia a proprio nome"
  on public.segnalazione for insert to authenticated
  with check (utente_id = (select auth.uid()) and stato = 'aperta');

create policy "segnalazione: autore e amministratore leggono"
  on public.segnalazione for select to authenticated
  using (utente_id = (select auth.uid()) or (select public.e_amministratore()));

create policy "segnalazione: l'amministratore cambia lo stato"
  on public.segnalazione for update to authenticated
  using ((select public.e_amministratore()))
  with check ((select public.e_amministratore()));
