-- =====================================================================
-- FantaD - Dettaglio dei punteggi di una scheda (card US_FD_08, FD-RF-08,
-- mockup FD-MU-16)
--
-- Contenuto:
--   1. punti_dei_calciatori: i punti di ogni calciatore schierato in una
--      scheda; punti_delle_schede la usa, così la formula è una sola
--   2. dettaglio_punteggio_scheda: il dettaglio di una scheda pubblicata
--   3. mie_schede: aggiunge il punteggio delle giornate pubblicate
--
-- Nessuna formula nuova: gol x bonus_gol + ammonizioni x malus_ammonizione
-- per ogni calciatore schierato (un calciatore senza riga in prestazione
-- vale 0) e bonus_pronostico_esatto se il pronostico coincide con il
-- risultato (UC-FD-07, passo 5). Dall'app si chiama solo con supabase.rpc.
-- =====================================================================


-- =====================================================================
-- 1. PUNTI DEI CALCIATORI DI UNA SCHEDA
-- Una riga per ogni calciatore schierato, con gol e ammonizioni della
-- partita. Una scheda senza pronostico non dà punti ai calciatori (come
-- in punti_delle_schede). Tutti i conti sono in numeric.
-- È una funzione interna: dall'app non si chiama.
-- =====================================================================

create function public.punti_dei_calciatori(p_scheda_id uuid)
returns table (calciatore_id integer, gol integer, ammonizioni integer, punti numeric)
language sql stable set search_path = ''
as $$
  select
    sc.calciatore_id,
    coalesce(pr.gol, 0)::integer,
    coalesce(pr.ammonizioni, 0)::integer,
    coalesce(pr.gol, 0) * r.bonus_gol + coalesce(pr.ammonizioni, 0) * r.malus_ammonizione
  from public.scheda_di_giornata s
  join public.regolamento r on r.lega_id = s.lega_id
  join public.schieramento sc on sc.scheda_id = s.id
  left join public.prestazione pr
    on pr.calciatore_id = sc.calciatore_id and pr.partita_id = s.partita_id
  where s.id = p_scheda_id
    and s.gol_casa_pronostico is not null;
$$;

revoke execute on function public.punti_dei_calciatori(uuid) from public, anon, authenticated;

-- Stessa firma e stessi risultati di prima: i punti dei calciatori ora
-- vengono dalla funzione qui sopra, che è anche quella del dettaglio.
create or replace function public.punti_delle_schede(p_giornata_id uuid)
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
    coalesce((select sum(c.punti) from public.punti_dei_calciatori(s.id) as c), 0)
  from public.scheda_di_giornata s
  join public.partita p     on p.id = s.partita_id
  join public.regolamento r on r.lega_id = s.lega_id
  where s.giornata_id = p_giornata_id;
$$;


-- =====================================================================
-- 2. DETTAGLIO DEL PUNTEGGIO DI UNA SCHEDA (FD-RF-08)
-- Solo a giornata pubblicata ('conclusa') e solo per i partecipanti della
-- lega: il proprietario, il Presidente e gli altri, come la policy sulle
-- schede delle giornate concluse. Prima della pubblicazione nessuno lo
-- vede, nemmeno il Presidente (il suo riepilogo è quello del calcolo).
-- Una scheda che non esiste si comporta come quella di un'altra lega.
-- Restituisce, in una sola lettura:
--   - lega, giornata, squadre e risultato reale della partita;
--   - il pronostico (null se la scheda non è stata compilata) e i suoi punti;
--   - i calciatori schierati (prima la squadra di casa, poi l'ospite) con
--     gol, ammonizioni e punti; vuoto se la scheda non è stata compilata;
--   - il totale salvato della scheda (0 se non compilata);
--   - i valori del regolamento della lega.
-- Dall'app: supabase.rpc('dettaglio_punteggio_scheda', { p_scheda_id })
-- =====================================================================

create function public.dettaglio_punteggio_scheda(p_scheda_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_scheda public.scheda_di_giornata%rowtype;
  v_stato  text;
begin
  select s.* into v_scheda
  from public.scheda_di_giornata s
  where s.id = p_scheda_id;

  if not found or not public.e_partecipante(v_scheda.lega_id) then
    raise exception 'Solo i partecipanti della lega possono consultare i punteggi'
      using errcode = '42501';
  end if;

  select g.stato into v_stato
  from public.giornata_di_lega g
  where g.id = v_scheda.giornata_id;

  if v_stato <> 'conclusa' then
    raise exception 'I punteggi di questa giornata non sono ancora pubblicati';
  end if;

  return (
    select jsonb_build_object(
      'scheda_id', s.id,
      'lega', l.nome,
      'numero_giornata', g.numero,
      'squadra_casa', casa.nome,
      'squadra_ospite', ospite.nome,
      'gol_casa', p.gol_casa,
      'gol_ospite', p.gol_ospite,
      'compilata', s.gol_casa_pronostico is not null,
      'gol_casa_pronostico', s.gol_casa_pronostico,
      'gol_ospite_pronostico', s.gol_ospite_pronostico,
      'punti_pronostico', coalesce((
        select pp.punti_pronostico
        from public.punti_delle_schede(s.giornata_id) as pp
        where pp.scheda_id = s.id
      ), 0),
      'calciatori', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', c.id,
            'nome', c.nome,
            'cognome', c.cognome,
            'squadra', sq.nome,
            'casa', sq.id = p.squadra_casa_id,
            'gol', pc.gol,
            'ammonizioni', pc.ammonizioni,
            'punti', pc.punti
          )
          order by sq.id <> p.squadra_casa_id, c.cognome, c.nome
        )
        from public.punti_dei_calciatori(s.id) as pc
        join public.calciatore c on c.id = pc.calciatore_id
        join public.squadra sq   on sq.id = c.squadra_id
      ), '[]'::jsonb),
      'totale', coalesce(s.punteggio, 0),
      'regolamento', jsonb_build_object(
        'bonus_gol', r.bonus_gol,
        'malus_ammonizione', r.malus_ammonizione,
        'bonus_pronostico_esatto', r.bonus_pronostico_esatto
      )
    )
    from public.scheda_di_giornata s
    join public.lega l            on l.id = s.lega_id
    join public.giornata_di_lega g on g.id = s.giornata_id
    join public.partita p         on p.id = s.partita_id
    join public.squadra casa      on casa.id = p.squadra_casa_id
    join public.squadra ospite    on ospite.id = p.squadra_ospite_id
    join public.regolamento r     on r.lega_id = s.lega_id
    where s.id = p_scheda_id
  );
end;
$$;

revoke execute on function public.dettaglio_punteggio_scheda(uuid) from public, anon;
grant execute on function public.dettaglio_punteggio_scheda(uuid) to authenticated;


-- =====================================================================
-- 3. LE MIE SCHEDE, CON I PUNTI DELLE GIORNATE PUBBLICATE
-- Come prima, più:
--   - per ogni giornata 'pubblicata' (true da 'conclusa');
--   - per ogni scheda 'punteggio', solo se la giornata è pubblicata: prima
--     il campo manca del tutto, così il punteggio non esce mai dalla funzione.
-- Nessun campo di prima è stato tolto.
-- =====================================================================

create or replace function public.mie_schede(p_lega_id uuid)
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
            'pubblicata', g.stato = 'conclusa',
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
                ) || case
                  when g.stato = 'conclusa' then jsonb_build_object('punteggio', s.punteggio)
                  else '{}'::jsonb
                end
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
