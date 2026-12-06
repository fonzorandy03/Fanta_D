-- =====================================================================
-- FantaD - Assegnazione dei punti ai calciatori (card US_FD_26,
-- UC-FD-07 passi 1-6)
--
-- Contenuto:
--   1. Punti di ogni scheda di una giornata
--   2. giornate_da_calcolare: le giornate concluse non ancora pubblicate
--   3. calcola_giornata: calcola e salva i punteggi
--   4. Fino alla pubblicazione i punteggi li legge solo il Presidente
--
-- Stati della giornata di lega (statechart): nessuno scrive 'in_corso' o
-- 'pronta_per_il_calcolo', quindi che una giornata sia pronta si ricava
-- dalle sue partite. Il calcolo la porta a 'calcolata' e si può ripetere
-- finché non è pubblicata. 'conclusa' è riservato alla pubblicazione
-- (card US_FD_10).
-- =====================================================================


-- =====================================================================
-- 1. PUNTI DELLE SCHEDE (UC-FD-07, passo 5)
-- bonus_pronostico_esatto se il pronostico coincide con il risultato, più,
-- per ogni calciatore schierato, gol x bonus_gol + ammonizioni x
-- malus_ammonizione. Una scheda non compilata vale 0; un calciatore senza
-- riga in prestazione vale 0. Tutti i conti sono in numeric.
-- È una funzione interna: dall'app non si chiama.
-- =====================================================================

create function public.punti_delle_schede(p_giornata_id uuid)
returns table (scheda_id uuid, punti_pronostico numeric, punti_calciatori numeric)
language sql stable set search_path = ''
as $$
  select
    s.id,
    case
      when s.gol_casa_pronostico = p.gol_casa and s.gol_ospite_pronostico = p.gol_ospite
        then r.bonus_pronostico_esatto
      else 0
    end,
    case
      when s.gol_casa_pronostico is null then 0
      else coalesce((
        select sum(pr.gol * r.bonus_gol + pr.ammonizioni * r.malus_ammonizione)
        from public.schieramento sc
        join public.prestazione pr
          on pr.calciatore_id = sc.calciatore_id and pr.partita_id = s.partita_id
        where sc.scheda_id = s.id
      ), 0)
    end
  from public.scheda_di_giornata s
  join public.partita p     on p.id = s.partita_id
  join public.regolamento r on r.lega_id = s.lega_id
  where s.giornata_id = p_giornata_id;
$$;

revoke execute on function public.punti_delle_schede(uuid) from public, anon, authenticated;


-- =====================================================================
-- 2. GIORNATE DA CALCOLARE (UC-FD-07, passo 2)
-- Le giornate della lega con tutte le partite selezionate concluse e non
-- ancora pubblicate, comprese quelle già calcolate. Per ognuna dice se le
-- statistiche ci sono e, se mancano, di quali partite.
-- Dall'app: supabase.rpc('giornate_da_calcolare', { p_lega_id })
-- =====================================================================

create function public.giornate_da_calcolare(p_lega_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.e_presidente(p_lega_id) then
    raise exception 'Solo il Presidente di Lega può calcolare la giornata'
      using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'lega', l.nome,
      'giornate', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', g.id,
            'numero', g.numero,
            'calcolata', g.stato = 'calcolata',
            'statistiche_disponibili', stat.mancanti is null,
            'partite_senza_statistiche', coalesce(stat.mancanti, '[]'::jsonb)
          )
          order by g.numero
        )
        from public.giornata_di_lega g
        cross join lateral (
          select jsonb_agg(casa.nome || ' – ' || ospite.nome order by p.data_ora, casa.nome)
                   filter (where not p.statistiche_disponibili) as mancanti
          from public.selezione s
          join public.partita p      on p.id = s.partita_id
          join public.squadra casa   on casa.id = p.squadra_casa_id
          join public.squadra ospite on ospite.id = p.squadra_ospite_id
          where s.giornata_id = g.id
        ) as stat
        where g.lega_id = l.id
          and g.stato <> 'conclusa'
          and exists (select 1 from public.selezione s where s.giornata_id = g.id)
          and not exists (
            select 1
            from public.selezione s
            join public.partita p on p.id = s.partita_id
            where s.giornata_id = g.id and p.stato <> 'conclusa'
          )
      ), '[]'::jsonb)
    )
    from public.lega l
    where l.id = p_lega_id
  );
end;
$$;

revoke execute on function public.giornate_da_calcolare(uuid) from public, anon;
grant execute on function public.giornate_da_calcolare(uuid) to authenticated;


-- =====================================================================
-- 3. CALCOLO DELLA GIORNATA (UC-FD-07, passi 4, 5 e 6)
-- Tutto in un'unica transazione: se un controllo fallisce non cambia
-- niente. Salva il punteggio di ogni scheda, porta la giornata a
-- 'calcolata' e restituisce il riepilogo. Su una giornata già calcolata
-- ricalcola e sovrascrive. La pubblicazione (passi 7 e 8, US_FD_10) è
-- un'altra funzione.
-- Dall'app: supabase.rpc('calcola_giornata', { p_giornata_id })
-- =====================================================================

create function public.calcola_giornata(p_giornata_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_giornata public.giornata_di_lega%rowtype;
  v_schede   jsonb;
begin
  if p_giornata_id is null then
    raise exception 'Seleziona una giornata da calcolare';
  end if;

  -- una giornata che non esiste si comporta come quella di un'altra lega
  if not exists (
    select 1 from public.giornata_di_lega g
    where g.id = p_giornata_id and public.e_presidente(g.lega_id)
  ) then
    raise exception 'Solo il Presidente di Lega può calcolare la giornata'
      using errcode = '42501';
  end if;

  -- il blocco sulla riga mette in fila due calcoli della stessa giornata
  select * into v_giornata
  from public.giornata_di_lega
  where id = p_giornata_id
  for no key update;

  if v_giornata.stato = 'conclusa' then
    raise exception 'La giornata è già stata pubblicata';
  end if;

  if not exists (select 1 from public.selezione s where s.giornata_id = p_giornata_id)
     or exists (
       select 1
       from public.selezione s
       join public.partita p on p.id = s.partita_id
       where s.giornata_id = p_giornata_id and p.stato <> 'conclusa'
     ) then
    raise exception 'Le partite della giornata non sono ancora concluse';
  end if;

  if exists (
    select 1
    from public.selezione s
    join public.partita p on p.id = s.partita_id
    where s.giornata_id = p_giornata_id and not p.statistiche_disponibili
  ) then
    raise exception 'I dati della giornata non sono ancora disponibili. Riprova più tardi.';
  end if;

  if not exists (select 1 from public.regolamento where lega_id = v_giornata.lega_id) then
    raise exception 'La lega non ha un regolamento';
  end if;

  -- salvataggio e riepilogo in un'unica istruzione, così leggono gli stessi dati
  with salvate as (
    update public.scheda_di_giornata s
    set punteggio = punti.punti_pronostico + punti.punti_calciatori
    from public.punti_delle_schede(p_giornata_id) as punti
    where s.id = punti.scheda_id
    returning s.id, s.partecipazione_id, s.partita_id, s.punteggio,
              s.gol_casa_pronostico, s.gol_ospite_pronostico,
              punti.punti_pronostico, punti.punti_calciatori
  )
  select jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'partecipante', u.nome_utente,
      'nome_squadra', pa.nome_squadra,
      'squadra_casa', casa.nome,
      'squadra_ospite', ospite.nome,
      'gol_casa', p.gol_casa,
      'gol_ospite', p.gol_ospite,
      'gol_casa_pronostico', s.gol_casa_pronostico,
      'gol_ospite_pronostico', s.gol_ospite_pronostico,
      'punti_pronostico', s.punti_pronostico,
      'punti_calciatori', s.punti_calciatori,
      'totale', s.punteggio
    )
    order by u.nome_utente, p.data_ora, casa.nome
  )
  into v_schede
  from salvate s
  join public.partecipazione pa on pa.id = s.partecipazione_id
  join public.utente u          on u.id = pa.utente_id
  join public.partita p         on p.id = s.partita_id
  join public.squadra casa      on casa.id = p.squadra_casa_id
  join public.squadra ospite    on ospite.id = p.squadra_ospite_id;

  update public.giornata_di_lega set stato = 'calcolata' where id = p_giornata_id;

  return jsonb_build_object(
    'giornata_id', v_giornata.id,
    'numero', v_giornata.numero,
    'schede', coalesce(v_schede, '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.calcola_giornata(uuid) from public, anon;
grant execute on function public.calcola_giornata(uuid) to authenticated;


-- =====================================================================
-- 4. PUNTEGGI VISIBILI SOLO DOPO LA PUBBLICAZIONE
-- mie_schede e dettaglio_scheda non restituiscono il punteggio, ma con la
-- lettura diretta della tabella il proprietario lo vedrebbe. Mentre la
-- giornata è 'calcolata' le righe delle schede le legge solo il
-- Presidente; da 'conclusa' tutti i partecipanti, come prima. I calciatori
-- schierati seguono la visibilità della scheda.
-- =====================================================================

drop policy "scheda: proprietario e presidente leggono" on public.scheda_di_giornata;

create policy "scheda: proprietario e presidente leggono"
  on public.scheda_di_giornata for select to authenticated
  using (
    public.e_presidente(lega_id)
    or (
      exists (select 1 from public.partecipazione p
              where p.id = partecipazione_id and p.utente_id = (select auth.uid()))
      and exists (select 1 from public.giornata_di_lega g
                  where g.id = giornata_id and g.stato <> 'calcolata')
    )
    or (public.e_partecipante(lega_id)
        and exists (select 1 from public.giornata_di_lega g
                    where g.id = giornata_id and g.stato = 'conclusa'))
  );
