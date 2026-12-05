-- =====================================================================
-- FantaD - Compilazione della scheda partita (card US_FD_06, UC-FD-02)
--
-- Contenuto:
--   1. Quando una scheda è chiusa
--   2. mie_schede: le schede dell'utente in una lega
--   3. dettaglio_scheda: una scheda con le rose delle due squadre
--   4. salva_scheda: salva pronostico e calciatori
--   5. Schede e calciatori schierati si scrivono solo con le funzioni
--
-- L'ora di riferimento è sempre quella del server.
-- =====================================================================


-- =====================================================================
-- 1. SCHEDA CHIUSA
-- Nessuno scrive 'chiusa' allo scoccare dell'orario: una scheda è chiusa se
-- lo stato lo dice, oppure se la sua giornata (o la sua partita) è iniziata.
-- Chi legge la colonna stato da sola non ha quindi l'informazione completa.
-- Sono funzioni interne: dall'app non si chiamano.
-- =====================================================================

create function public.scheda_chiusa(p_scheda_id uuid)
returns boolean
language sql stable set search_path = ''
as $$
  select s.stato = 'chiusa'
      or p.data_ora <= now()
      or p.stato <> 'programmata'
      or public.giornata_iniziata(s.lega_id, g.numero)
  from public.scheda_di_giornata s
  join public.giornata_di_lega g on g.id = s.giornata_id
  join public.partita p          on p.id = s.partita_id
  where s.id = p_scheda_id;
$$;

-- Primo calcio d'inizio della giornata nel girone della lega: da quel
-- momento le schede si chiudono.
create function public.inizio_giornata(p_lega_id uuid, p_numero smallint)
returns timestamptz
language sql stable set search_path = ''
as $$
  select min(p.data_ora)
  from public.lega l
  join public.squadra casa   on casa.girone_id = l.girone_id
  join public.partita p      on p.squadra_casa_id = casa.id
  join public.squadra ospite on ospite.id = p.squadra_ospite_id and ospite.girone_id = l.girone_id
  where l.id = p_lega_id and p.numero_giornata = p_numero;
$$;

revoke execute on function public.scheda_chiusa(uuid) from public, anon, authenticated;
revoke execute on function public.inizio_giornata(uuid, smallint) from public, anon, authenticated;


-- =====================================================================
-- 2. LE MIE SCHEDE (UC-FD-02, passo 1)
-- Tutte le giornate della lega in cui chi chiama ha delle schede, dalla più
-- recente. Anche il Presidente riceve solo le proprie.
-- Dall'app: supabase.rpc('mie_schede', { p_lega_id })
-- =====================================================================

create function public.mie_schede(p_lega_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_partecipazione uuid;
begin
  select id into v_partecipazione
  from public.partecipazione
  where lega_id = p_lega_id and utente_id = (select auth.uid());

  if v_partecipazione is null then
    raise exception 'Non partecipi a questa lega' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'lega', l.nome,
      'giornate', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'numero', g.numero,
            'inizio', public.inizio_giornata(g.lega_id, g.numero),
            'schede', (
              select jsonb_agg(
                jsonb_build_object(
                  'id', s.id,
                  'squadra_casa', casa.nome,
                  'squadra_ospite', ospite.nome,
                  'data_ora', p.data_ora,
                  'stato', case when public.scheda_chiusa(s.id) then 'chiusa' else s.stato end,
                  'gol_casa', s.gol_casa_pronostico,
                  'gol_ospite', s.gol_ospite_pronostico
                )
                order by p.data_ora, casa.nome
              )
              from public.scheda_di_giornata s
              join public.partita p      on p.id = s.partita_id
              join public.squadra casa   on casa.id = p.squadra_casa_id
              join public.squadra ospite on ospite.id = p.squadra_ospite_id
              where s.giornata_id = g.id and s.partecipazione_id = v_partecipazione
            )
          )
          order by g.numero desc
        )
        from public.giornata_di_lega g
        where g.lega_id = l.id
          and exists (
            select 1 from public.scheda_di_giornata s
            where s.giornata_id = g.id and s.partecipazione_id = v_partecipazione
          )
      ), '[]'::jsonb)
    )
    from public.lega l
    where l.id = p_lega_id
  );
end;
$$;

revoke execute on function public.mie_schede(uuid) from public, anon;
grant execute on function public.mie_schede(uuid) to authenticated;


-- =====================================================================
-- 3. DETTAGLIO DI UNA SCHEDA (UC-FD-02, passo 2)
-- La scheda con le rose delle due squadre; i calciatori già schierati sono
-- segnati. Solo il proprietario la riceve.
-- Dall'app: supabase.rpc('dettaglio_scheda', { p_scheda_id })
-- =====================================================================

create function public.rosa_della_scheda(p_scheda_id uuid, p_squadra_id integer)
returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', sq.id,
    'nome', sq.nome,
    'calciatori', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'nome', c.nome,
          'cognome', c.cognome,
          'ruolo', c.ruolo,
          'schierato', exists (
            select 1 from public.schieramento sc
            where sc.scheda_id = p_scheda_id and sc.calciatore_id = c.id
          )
        )
        order by
          array_position(array['portiere', 'difensore', 'centrocampista', 'attaccante'], c.ruolo),
          c.cognome, c.nome
      )
      from public.calciatore c
      where c.squadra_id = sq.id
    ), '[]'::jsonb)
  )
  from public.squadra sq
  where sq.id = p_squadra_id;
$$;

revoke execute on function public.rosa_della_scheda(uuid, integer) from public, anon, authenticated;

create function public.dettaglio_scheda(p_scheda_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scheda public.scheda_di_giornata%rowtype;
begin
  select s.* into v_scheda
  from public.scheda_di_giornata s
  join public.partecipazione pa on pa.id = s.partecipazione_id
  where s.id = p_scheda_id and pa.utente_id = (select auth.uid());

  if not found then
    raise exception 'Questa scheda non è tua' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'id', v_scheda.id,
      'lega_id', v_scheda.lega_id,
      'numero_giornata', g.numero,
      'data_ora', p.data_ora,
      'inizio_giornata', public.inizio_giornata(g.lega_id, g.numero),
      'chiusa', public.scheda_chiusa(v_scheda.id),
      'salvata_almeno_una_volta', v_scheda.data_salvataggio is not null,
      'gol_casa', v_scheda.gol_casa_pronostico,
      'gol_ospite', v_scheda.gol_ospite_pronostico,
      'bonus_gol', (select r.bonus_gol from public.regolamento r where r.lega_id = g.lega_id),
      'squadra_casa', public.rosa_della_scheda(v_scheda.id, p.squadra_casa_id),
      'squadra_ospite', public.rosa_della_scheda(v_scheda.id, p.squadra_ospite_id)
    )
    from public.giornata_di_lega g
    join public.partita p on p.id = v_scheda.partita_id
    where g.id = v_scheda.giornata_id
  );
end;
$$;

revoke execute on function public.dettaglio_scheda(uuid) from public, anon;
grant execute on function public.dettaglio_scheda(uuid) to authenticated;


-- =====================================================================
-- 4. SALVATAGGIO DELLA SCHEDA (UC-FD-02, passi 4 e 5)
-- Tutto in un'unica transazione: se un controllo fallisce non cambia niente.
-- Giornata iniziata (4.d): la funzione NON lancia un errore, che con il
-- rollback annullerebbe anche la chiusura. Segna la scheda 'chiusa' e
-- restituisce l'esito.
--   { "esito": "salvata" }
--   { "esito": "chiusa", "salvata_almeno_una_volta": true | false }
-- Dall'app: supabase.rpc('salva_scheda',
--             { p_scheda_id, p_gol_casa, p_gol_ospite, p_calciatori })
-- =====================================================================

create function public.salva_scheda(
  p_scheda_id  uuid,
  p_gol_casa   integer,
  p_gol_ospite integer,
  p_calciatori integer[]
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_scheda public.scheda_di_giornata%rowtype;
  v_casa   public.squadra%rowtype;
  v_ospite public.squadra%rowtype;
begin
  -- il blocco sulla riga mette in fila due salvataggi della stessa scheda
  select s.* into v_scheda
  from public.scheda_di_giornata s
  join public.partecipazione pa on pa.id = s.partecipazione_id
  where s.id = p_scheda_id and pa.utente_id = (select auth.uid())
  for no key update of s;

  if not found then
    raise exception 'Questa scheda non è tua' using errcode = '42501';
  end if;

  -- viene prima degli altri controlli: un salvataggio tardivo chiude la
  -- scheda anche se i dati non sono validi
  if public.scheda_chiusa(p_scheda_id) then
    update public.scheda_di_giornata set stato = 'chiusa'
    where id = p_scheda_id and stato <> 'chiusa';

    return jsonb_build_object(
      'esito', 'chiusa',
      'salvata_almeno_una_volta', v_scheda.data_salvataggio is not null
    );
  end if;

  if p_gol_casa is null or p_gol_ospite is null
     or p_gol_casa not between 0 and 20
     or p_gol_ospite not between 0 and 20 then
    raise exception 'Il risultato deve essere composto da numeri interi tra 0 e 20';
  end if;

  if coalesce(cardinality(p_calciatori), 0) <> 5
     or (select count(distinct scelto) from unnest(p_calciatori) as scelto) <> 5 then
    raise exception 'Devi schierare esattamente 5 calciatori';
  end if;

  select casa.* into v_casa
  from public.partita p join public.squadra casa on casa.id = p.squadra_casa_id
  where p.id = v_scheda.partita_id;

  select ospite.* into v_ospite
  from public.partita p join public.squadra ospite on ospite.id = p.squadra_ospite_id
  where p.id = v_scheda.partita_id;

  if (select count(*) from public.calciatore
      where id = any (p_calciatori) and squadra_id in (v_casa.id, v_ospite.id)) <> 5 then
    raise exception 'I calciatori scelti non giocano in questa partita';
  end if;

  if not exists (select 1 from public.calciatore
                 where id = any (p_calciatori) and squadra_id = v_casa.id) then
    raise exception 'Non puoi salvare: manca almeno un calciatore del %', v_casa.nome;
  end if;

  if not exists (select 1 from public.calciatore
                 where id = any (p_calciatori) and squadra_id = v_ospite.id) then
    raise exception 'Non puoi salvare: manca almeno un calciatore del %', v_ospite.nome;
  end if;

  delete from public.schieramento where scheda_id = p_scheda_id;

  insert into public.schieramento (scheda_id, calciatore_id)
  select p_scheda_id, scelto from unnest(p_calciatori) as scelto;

  update public.scheda_di_giornata
  set stato = 'salvata',
      gol_casa_pronostico = p_gol_casa,
      gol_ospite_pronostico = p_gol_ospite,
      data_salvataggio = now()
  where id = p_scheda_id;

  return jsonb_build_object('esito', 'salvata');
end;
$$;

revoke execute on function public.salva_scheda(uuid, integer, integer, integer[]) from public, anon;
grant execute on function public.salva_scheda(uuid, integer, integer, integer[]) to authenticated;


-- =====================================================================
-- 5. SCRITTURA SOLO CON LE FUNZIONI
-- Con la scrittura diretta si potrebbero schierare sei calciatori, o
-- calciatori di altre squadre, o cambiare il pronostico a partita iniziata.
-- Si tolgono sia le policy sia i permessi, così il tentativo dà errore.
-- La lettura resta com'è.
-- =====================================================================

drop policy "scheda: il proprietario compila finché non è chiusa" on public.scheda_di_giornata;
drop policy "schieramento: il proprietario schiera" on public.schieramento;
drop policy "schieramento: il proprietario toglie" on public.schieramento;

revoke insert, update, delete on public.scheda_di_giornata, public.schieramento
  from authenticated;
