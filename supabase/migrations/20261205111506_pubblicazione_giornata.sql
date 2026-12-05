-- =====================================================================
-- FantaD - Pubblicazione dei punteggi e classifica di lega (card US_FD_10,
-- FD-RF-10, UC-FD-07 passi 7 e 8)
--
-- Contenuto:
--   1. pubblica_giornata: pubblica i punteggi calcolati e aggiorna la
--      classifica
--
-- La classifica è la vista classifica_di_lega: punti totali decrescenti, a
-- pari punti stessa posizione. Il RAD non prevede altri criteri, quindi la
-- vista non cambia.
-- =====================================================================


-- =====================================================================
-- 1. PUBBLICAZIONE DELLA GIORNATA (UC-FD-07, passi 7 e 8)
-- Pubblica i punteggi salvati dal calcolo, cioè quelli del riepilogo
-- controllato dal Presidente, senza ricalcolarli.
-- Ai punti totali di ogni partecipante AGGIUNGE la somma delle sue schede
-- della giornata: il totale non si ricostruisce dalle schede, così le
-- correzioni manuali del Presidente (UC-FD-08) restano.
-- Tutto in un'unica transazione (exit on failure: punteggi non pubblicati
-- e classifica invariata). La giornata passa a 'conclusa', quindi non si
-- pubblica due volte e da quel momento i partecipanti vedono i punteggi.
-- Restituisce la classifica aggiornata.
-- Dall'app: supabase.rpc('pubblica_giornata', { p_giornata_id })
-- =====================================================================

create function public.pubblica_giornata(p_giornata_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_giornata public.giornata_di_lega%rowtype;
  v_data     timestamptz := now();
begin
  -- una giornata che non esiste si comporta come quella di un'altra lega
  if not exists (
    select 1 from public.giornata_di_lega g
    where g.id = p_giornata_id and public.e_presidente(g.lega_id)
  ) then
    raise exception 'Solo il Presidente di Lega può pubblicare la giornata'
      using errcode = '42501';
  end if;

  -- il blocco sulla riga mette in fila due pubblicazioni (o un calcolo e una
  -- pubblicazione) della stessa giornata: la seconda la trova già conclusa
  select * into v_giornata
  from public.giornata_di_lega
  where id = p_giornata_id
  for no key update;

  if v_giornata.stato = 'conclusa' then
    raise exception 'La giornata è già stata pubblicata';
  end if;

  if v_giornata.stato <> 'calcolata' then
    raise exception 'Calcola la giornata prima di pubblicarla';
  end if;

  -- chi non ha schede nella giornata non cambia
  update public.partecipazione pa
  set punteggio_totale = pa.punteggio_totale + giornata.punti
  from (
    select s.partecipazione_id, sum(coalesce(s.punteggio, 0)) as punti
    from public.scheda_di_giornata s
    where s.giornata_id = p_giornata_id
    group by s.partecipazione_id
  ) as giornata
  where pa.id = giornata.partecipazione_id;

  update public.lega
  set data_aggiornamento_classifica = v_data
  where id = v_giornata.lega_id;

  update public.giornata_di_lega set stato = 'conclusa' where id = p_giornata_id;

  return jsonb_build_object(
    'giornata_id', v_giornata.id,
    'numero', v_giornata.numero,
    'data_aggiornamento', v_data,
    'classifica', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'posizione', c.posizione,
          'partecipante', c.nome_utente,
          'nome_squadra', c.nome_squadra,
          'punti_totali', c.punteggio_totale,
          'punti_giornata', coalesce((
            select sum(coalesce(s.punteggio, 0))
            from public.scheda_di_giornata s
            join public.partecipazione pa on pa.id = s.partecipazione_id
            where s.giornata_id = p_giornata_id and pa.utente_id = c.utente_id
          ), 0)
        )
        order by c.posizione, c.nome_utente
      )
      from public.classifica_di_lega c
      where c.lega_id = v_giornata.lega_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.pubblica_giornata(uuid) from public, anon;
grant execute on function public.pubblica_giornata(uuid) to authenticated;
