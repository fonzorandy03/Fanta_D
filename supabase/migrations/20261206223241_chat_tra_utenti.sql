create schema chat_privato;
revoke all on schema chat_privato from public, anon, authenticated;
grant usage on schema chat_privato to authenticated;

create table public.conversazione (
  id uuid primary key default gen_random_uuid(),
  utente_a uuid not null references public.utente(id) on delete cascade,
  utente_b uuid not null references public.utente(id) on delete cascade,
  data_aggiornamento timestamptz not null default now(),
  constraint conversazione_coppia_ordinata check (utente_a < utente_b),
  unique (utente_a, utente_b)
);

create index conversazione_utente_a_data_idx on public.conversazione (utente_a, data_aggiornamento desc, id);
create index conversazione_utente_b_data_idx on public.conversazione (utente_b, data_aggiornamento desc, id);

create table public.messaggio (
  id bigint generated always as identity primary key,
  conversazione_id uuid not null references public.conversazione(id) on delete cascade,
  autore_id uuid not null references public.utente(id) on delete cascade,
  testo text not null check (char_length(testo) between 1 and 1000 and testo ~ '[^[:space:]]'),
  chiave_invio text not null check (chiave_invio ~ '^[a-z0-9-]{12,64}$'),
  data_invio timestamptz not null default clock_timestamp(),
  unique (conversazione_id, autore_id, chiave_invio)
);

create index messaggio_conversazione_id_idx on public.messaggio (conversazione_id, id desc);

alter table public.conversazione enable row level security;
alter table public.messaggio enable row level security;
revoke all on public.conversazione, public.messaggio from public, anon, authenticated;
grant select on public.conversazione, public.messaggio to authenticated;

create policy "conversazione: solo partecipanti leggono"
on public.conversazione for select to authenticated
using ((select auth.uid()) in (utente_a, utente_b));

create policy "messaggio: solo partecipanti leggono"
on public.messaggio for select to authenticated
using (exists (
  select 1 from public.conversazione c
  where c.id = conversazione_id and (select auth.uid()) in (c.utente_a, c.utente_b)
));

-- La ricerca per nome esatto restituisce solo un dialogo con l'utente chiamante.
create function chat_privato.apri_conversazione(p_nome_utente text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  mittente uuid := auth.uid();
  destinatario uuid;
  primo uuid;
  secondo uuid;
  dialogo uuid;
begin
  if mittente is null or not exists (
    select 1 from public.utente where id = mittente and tipo_account = 'standard'
  ) then
    raise exception 'chat_accesso_negato' using errcode = '42501';
  end if;
  select id into destinatario
  from public.utente
  where tipo_account = 'standard' and lower(nome_utente) = lower(btrim(p_nome_utente));

  if destinatario is null then raise exception 'chat_utente_non_trovato' using errcode = 'P0002'; end if;
  if mittente = destinatario then raise exception 'chat_destinatario_proprio' using errcode = '22023'; end if;

  primo := least(mittente, destinatario);
  secondo := greatest(mittente, destinatario);
  insert into public.conversazione (utente_a, utente_b)
  values (primo, secondo)
  on conflict (utente_a, utente_b) do nothing
  returning id into dialogo;

  if dialogo is null then
    select id into dialogo from public.conversazione where utente_a = primo and utente_b = secondo;
  end if;
  return dialogo;
end;
$$;

-- Espone il nome del solo interlocutore nei dialoghi dell'utente corrente.
create function chat_privato.elenca_conversazioni(p_id uuid)
returns table (id uuid, nome_utente text, data_aggiornamento timestamptz)
language sql stable security definer set search_path = ''
as $$
  select c.id, u.nome_utente::text, c.data_aggiornamento
  from public.conversazione c
  join public.utente u on u.id = case when c.utente_a = (select auth.uid()) then c.utente_b else c.utente_a end
  where (select auth.uid()) in (c.utente_a, c.utente_b) and (p_id is null or c.id = p_id);
$$;

create function chat_privato.invia_messaggio(p_id uuid, p_testo text, p_chiave text)
returns public.messaggio language plpgsql security definer set search_path = ''
as $$
declare
  mittente uuid := auth.uid();
  contenuto text := regexp_replace(p_testo, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  scritto public.messaggio;
begin
  if mittente is null or not exists (
    select 1 from public.conversazione where id = p_id and mittente in (utente_a, utente_b)
  ) then
    raise exception 'chat_accesso_negato' using errcode = '42501';
  end if;

  insert into public.messaggio (conversazione_id, autore_id, testo, chiave_invio)
  values (p_id, mittente, contenuto, p_chiave)
  on conflict (conversazione_id, autore_id, chiave_invio) do nothing
  returning * into scritto;

  if not found then
    select * into scritto from public.messaggio
    where conversazione_id = p_id and autore_id = mittente and chiave_invio = p_chiave;
    if scritto.testo is distinct from contenuto then
      raise exception 'chat_chiave_riutilizzata' using errcode = '22023';
    end if;
  else
    update public.conversazione set data_aggiornamento = greatest(data_aggiornamento, scritto.data_invio)
    where id = p_id;
  end if;

  return scritto;
end;
$$;

create function public.apri_conversazione(p_nome_utente text)
returns uuid language sql set search_path = ''
as $$ select chat_privato.apri_conversazione(p_nome_utente); $$;

create function public.elenca_conversazioni(p_id uuid default null)
returns table (id uuid, nome_utente text, data_aggiornamento timestamptz)
language sql stable set search_path = ''
as $$ select * from chat_privato.elenca_conversazioni(p_id); $$;

create function public.invia_messaggio(p_id uuid, p_testo text, p_chiave text)
returns table (id bigint, autore_id uuid, testo text, data_invio timestamptz)
language sql set search_path = ''
as $$
  select m.id, m.autore_id, m.testo, m.data_invio
  from chat_privato.invia_messaggio(p_id, p_testo, p_chiave) as m;
$$;

revoke all on function chat_privato.apri_conversazione(text),
  chat_privato.elenca_conversazioni(uuid), chat_privato.invia_messaggio(uuid, text, text),
  public.apri_conversazione(text), public.elenca_conversazioni(uuid),
  public.invia_messaggio(uuid, text, text) from public, anon, authenticated;
grant execute on function chat_privato.apri_conversazione(text),
  chat_privato.elenca_conversazioni(uuid), chat_privato.invia_messaggio(uuid, text, text),
  public.apri_conversazione(text), public.elenca_conversazioni(uuid),
  public.invia_messaggio(uuid, text, text) to authenticated;

-- Lo stack Supabase crea la pubblicazione. Postgres isolato può non averla.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime' and not puballtables)
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messaggio'
    ) then
    alter publication supabase_realtime add table public.messaggio;
  end if;
end;
$$;
