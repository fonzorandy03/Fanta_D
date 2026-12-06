-- =====================================================================
-- FantaD - Scelta delle partite di giornata (card US_FD_37, UC-FD-03)
--
-- Contenuto:
--   1. Regola della giornata corrente e della giornata iniziata
--   2. partite_giornata_corrente: le partite che il Presidente può scegliere
--   3. salva_partite_giornata: salva la scelta e genera le schede
--   4. Giornate e selezione si scrivono solo con le funzioni
--
-- Le partite di un girone sono quelle in cui entrambe le squadre sono
-- del girone. L'ora di riferimento è sempre quella del server.
-- =====================================================================


-- =====================================================================
-- 1. REGOLA DELLA GIORNATA
-- Una giornata è iniziata per una lega se almeno una partita del girone con
-- quel numero ha già l'orario passato o non è più 'programmata' (conta il
-- primo calcio d'inizio, anticipi compresi), oppure se la giornata di lega
-- non è più 'aperta'. La giornata corrente è, tra quelle non iniziate,
-- quella con il primo calcio d'inizio più vicino.
-- Sono funzioni interne: dall'app non si chiamano.
-- =====================================================================

create function public.giornata_iniziata(p_lega_id uuid, p_numero smallint)
returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select 1
    from public.lega l
    join public.squadra casa   on casa.girone_id = l.girone_id
    join public.partita p      on p.squadra_casa_id = casa.id
    join public.squadra ospite on ospite.id = p.squadra_ospite_id and ospite.girone_id = l.girone_id
    where l.id = p_lega_id
      and p.numero_giornata = p_numero
      and (p.data_ora <= now() or p.stato <> 'programmata')
  )
  or exists (
    select 1 from public.giornata_di_lega g
    where g.lega_id = p_lega_id and g.numero = p_numero and g.stato <> 'aperta'
  );
$$;

create function public.numero_giornata_corrente(p_lega_id uuid)
returns smallint
language sql stable set search_path = ''
as $$
  select p.numero_giornata
  from public.lega l
  join public.squadra casa   on casa.girone_id = l.girone_id
  join public.partita p      on p.squadra_casa_id = casa.id
  join public.squadra ospite on ospite.id = p.squadra_ospite_id and ospite.girone_id = l.girone_id
  where l.id = p_lega_id
    and not public.giornata_iniziata(l.id, p.numero_giornata)
  group by p.numero_giornata
  order by min(p.data_ora), p.numero_giornata
  limit 1;
$$;

revoke execute on function public.giornata_iniziata(uuid, smallint) from public, anon, authenticated;
revoke execute on function public.numero_giornata_corrente(uuid) from public, anon, authenticated;


-- =====================================================================
-- 2. PARTITE DELLA GIORNATA CORRENTE (UC-FD-03, passo 2)
-- Se il calendario non ha giornate da giocare, numero_giornata è null e
-- l'elenco è vuoto.
-- Dall'app: supabase.rpc('partite_giornata_corrente', { p_lega_id })
-- =====================================================================

create function public.partite_giornata_corrente(p_lega_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_numero smallint;
begin
  if not public.e_presidente(p_lega_id) then
    raise exception 'Solo il Presidente di Lega può scegliere le partite di giornata'
      using errcode = '42501';
  end if;

  v_numero := public.numero_giornata_corrente(p_lega_id);

  return (
    select jsonb_build_object(
      'girone', g.nome,
      'numero_giornata', v_numero,
      'partite', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'squadra_casa', casa.nome,
            'squadra_ospite', ospite.nome,
            'data_ora', p.data_ora,
            'selezionata', exists (
              select 1
              from public.selezione s
              join public.giornata_di_lega gl on gl.id = s.giornata_id
              where gl.lega_id = l.id and gl.numero = v_numero and s.partita_id = p.id
            )
          )
          order by p.data_ora, casa.nome
        )
        from public.partita p
        join public.squadra casa   on casa.id = p.squadra_casa_id and casa.girone_id = l.girone_id
        join public.squadra ospite on ospite.id = p.squadra_ospite_id and ospite.girone_id = l.girone_id
        where p.numero_giornata = v_numero
      ), '[]'::jsonb)
    )
    from public.lega l
    join public.girone g on g.id = l.girone_id
    where l.id = p_lega_id
  );
end;
$$;

revoke execute on function public.partite_giornata_corrente(uuid) from public, anon;
grant execute on function public.partite_giornata_corrente(uuid) to authenticated;


-- =====================================================================
-- 3. SALVATAGGIO DELLA SCELTA (UC-FD-03, passi 4 e 5)
-- Tutto in un'unica transazione: se un controllo o un inserimento fallisce
-- non viene salvato niente. Restituisce l'id della giornata di lega.
-- Le schede delle partite che restano non vengono toccate; quelle delle
-- partite tolte si cancellano per il cascade sulla selezione.
-- Dall'app: supabase.rpc('salva_partite_giornata',
--             { p_lega_id, p_numero_giornata, p_partite })
-- =====================================================================

create function public.salva_partite_giornata(
  p_lega_id         uuid,
  p_numero_giornata integer,
  p_partite         integer[]
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_numero   smallint;
  v_giornata uuid;
begin
  if not public.e_presidente(p_lega_id) then
    raise exception 'Solo il Presidente di Lega può scegliere le partite di giornata'
      using errcode = '42501';
  end if;

  if coalesce(cardinality(p_partite), 0) = 0 then
    raise exception 'Seleziona almeno una partita prima di salvare';
  end if;

  -- due salvataggi contemporanei sulla stessa lega si mettono in fila
  perform 1 from public.lega where id = p_lega_id for no key update;

  if p_numero_giornata between 1 and 38
     and public.giornata_iniziata(p_lega_id, p_numero_giornata::smallint) then
    raise exception 'La giornata è già iniziata: le partite non possono più essere modificate';
  end if;

  v_numero := public.numero_giornata_corrente(p_lega_id);

  if v_numero is null
     or p_numero_giornata is distinct from v_numero
     or exists (
       select 1
       from unnest(p_partite) as scelta (partita_id)
       where not exists (
         select 1
         from public.lega l
         join public.partita p      on p.id = scelta.partita_id
         join public.squadra casa   on casa.id = p.squadra_casa_id and casa.girone_id = l.girone_id
         join public.squadra ospite on ospite.id = p.squadra_ospite_id and ospite.girone_id = l.girone_id
         where l.id = p_lega_id and p.numero_giornata = v_numero
       )
     ) then
    raise exception 'Le partite scelte non appartengono al girone della lega o alla giornata corrente';
  end if;

  insert into public.giornata_di_lega (lega_id, numero)
  values (p_lega_id, v_numero)
  on conflict (lega_id, numero) do nothing;

  select id into v_giornata
  from public.giornata_di_lega
  where lega_id = p_lega_id and numero = v_numero;

  delete from public.selezione
  where giornata_id = v_giornata and partita_id <> all (p_partite);

  insert into public.selezione (giornata_id, partita_id)
  select distinct v_giornata, scelta.partita_id
  from unnest(p_partite) as scelta (partita_id)
  on conflict (giornata_id, partita_id) do nothing;

  -- una scheda "da compilare" per ogni partecipante (Presidente compreso)
  -- e per ogni partita scelta, solo dove manca
  insert into public.scheda_di_giornata (lega_id, giornata_id, partecipazione_id, partita_id)
  select p_lega_id, v_giornata, pa.id, s.partita_id
  from public.selezione s
  join public.partecipazione pa on pa.lega_id = p_lega_id
  where s.giornata_id = v_giornata
  on conflict (giornata_id, partecipazione_id, partita_id) do nothing;

  return v_giornata;
end;
$$;

revoke execute on function public.salva_partite_giornata(uuid, integer, integer[]) from public, anon;
grant execute on function public.salva_partite_giornata(uuid, integer, integer[]) to authenticated;


-- =====================================================================
-- 4. SCRITTURA SOLO CON LE FUNZIONI
-- Con la scrittura diretta il Presidente potrebbe cambiare le partite a
-- giornata iniziata, o cancellare la giornata e tutte le schede. La
-- lettura dei partecipanti resta com'è.
-- =====================================================================

drop policy "giornata: il presidente gestisce" on public.giornata_di_lega;
drop policy "selezione: il presidente gestisce" on public.selezione;
