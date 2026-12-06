-- =====================================================================
-- FantaD - Consultazione della classifica di lega (card US_FD_07,
-- FD-RF-07, mockup FD-MU-19)
--
-- Contenuto:
--   1. classifica_lega: la classifica di una lega, per i suoi partecipanti
--
-- I totali in classifica cambiano solo con la pubblicazione di una giornata
-- (pubblica_giornata, card US_FD_10) o con la modifica manuale del
-- Presidente (UC-FD-08): i punti di una giornata calcolata e non ancora
-- pubblicata non compaiono.
-- =====================================================================


-- =====================================================================
-- 1. CLASSIFICA DI LEGA (ConsultazioneClassificaControl)
-- Solo per i partecipanti della lega: agli altri, amministratore compreso,
-- un errore chiaro invece di una classifica vuota. Restituisce in una sola
-- lettura, quindi sempre coerenti tra loro:
--   - nome della lega;
--   - ultima giornata pubblicata (null se nessuna);
--   - data dell'ultimo aggiornamento della classifica;
--   - se chi chiama è il Presidente (per il comando di modifica dei punti);
--   - le righe della vista classifica_di_lega (punti decrescenti, a pari
--     punti stessa posizione e ordine per nome), con "sono_io".
-- Dall'app: supabase.rpc('classifica_lega', { p_lega_id })
-- =====================================================================

create function public.classifica_lega(p_lega_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  -- una lega che non esiste si comporta come una lega altrui
  if not public.e_partecipante(p_lega_id) then
    raise exception 'Solo i partecipanti della lega possono consultare la classifica'
      using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'lega', l.nome,
      'ultima_giornata', (
        select max(g.numero)
        from public.giornata_di_lega g
        where g.lega_id = l.id and g.stato = 'conclusa'
      ),
      'data_aggiornamento', l.data_aggiornamento_classifica,
      'presidente', public.e_presidente(l.id),
      'classifica', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'posizione', c.posizione,
            'partecipante', c.nome_utente,
            'nome_squadra', c.nome_squadra,
            'punti_totali', c.punteggio_totale,
            'sono_io', c.utente_id = (select auth.uid())
          )
          order by c.posizione, c.nome_utente
        )
        from public.classifica_di_lega c
        where c.lega_id = l.id
      ), '[]'::jsonb)
    )
    from public.lega l
    where l.id = p_lega_id
  );
end;
$$;

revoke execute on function public.classifica_lega(uuid) from public, anon;
grant execute on function public.classifica_lega(uuid) to authenticated;
