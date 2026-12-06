-- =====================================================================
-- FantaD - Aggiornamento del listone dei calciatori (card US_FD_28,
-- FD-RF-28)
--
-- Il RAD non ha un caso d'uso per FD-RF-28. Scelte della card:
--   - la fonte è il listone ufficiale fornito dall'Amministratore di Sistema
--     (descrizione dell'attore: "gestione del listone dei calciatori
--     (aggiunta nuovi acquisti)"; SDD, Gestione Dati Sportivi);
--   - l'aggiornamento lo avvia l'Amministratore e il sistema applica da solo
--     tutte le differenze, in un'unica operazione;
--   - lo stesso calciatore si riconosce da nome e cognome (senza distinzione
--     tra maiuscole e minuscole);
--   - si aggiungono i calciatori nuovi e si aggiornano ruolo e squadra di
--     quelli già presenti; nessun calciatore viene eliminato.
--
-- Nessuna tabella cambia. I messaggi non vengono dai documenti: sono gli
-- stessi di app/src/dati-sportivi/validazione/listone.ts.
-- =====================================================================


-- =====================================================================
-- aggiorna_listone
-- p_calciatori: array di oggetti
--   { "riga": 3, "nome": "Mario", "cognome": "Rossi",
--     "ruolo": "attaccante", "squadra": "Virtus Valle" }
-- "riga" è il numero della riga nel testo incollato dall'Amministratore e
-- serve solo ai messaggi; se manca vale la posizione nell'array.
--
-- Tutto o niente: alla prima riga non valida nessun calciatore cambia.
-- Restituisce { "aggiunti": n, "aggiornati": n, "invariati": n }.
--
-- security invoker: le policy "calciatore: amministratore" restano la
-- difesa sulla tabella; il controllo iniziale dà solo un messaggio chiaro.
-- Gli errori di validazione hanno codice 22023, che l'app mostra così come
-- sono; il divieto ha codice 42501.
-- Dall'app: supabase.rpc('aggiorna_listone', { p_calciatori })
-- =====================================================================

create function public.aggiorna_listone(p_calciatori jsonb)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_elemento   jsonb;
  v_posizione  bigint;
  v_numero     integer;
  v_nome       text;
  v_cognome    text;
  v_ruolo      text;
  v_squadra    text;
  v_squadra_id integer;
  v_squadre    jsonb;
  v_numeri     integer[] := '{}';
  v_nomi       text[]    := '{}';
  v_cognomi    text[]    := '{}';
  v_ruoli      text[]    := '{}';
  v_id_squadre integer[] := '{}';
  v_doppione   record;
  v_aggiunti   integer;
  v_aggiornati integer;
begin
  if not public.e_amministratore() then
    raise exception 'Solo l''Amministratore di Sistema può aggiornare il listone'
      using errcode = '42501';
  end if;

  if p_calciatori is null or jsonb_typeof(p_calciatori) <> 'array'
     or jsonb_array_length(p_calciatori) = 0 then
    raise exception 'Il listone è vuoto' using errcode = '22023';
  end if;

  if jsonb_array_length(p_calciatori) > 10000 then
    raise exception 'Il listone può contenere al massimo 10000 calciatori'
      using errcode = '22023';
  end if;

  -- due aggiornamenti contemporanei si mettono in fila
  perform pg_advisory_xact_lock(hashtext('fantad.aggiorna_listone'));

  -- squadre per nome, senza distinzione tra maiuscole e minuscole
  select coalesce(jsonb_object_agg(lower(s.nome), s.id), '{}'::jsonb)
  into v_squadre
  from public.squadra s;

  -- 1. controllo di ogni riga, nell'ordine del testo
  for v_elemento, v_posizione in
    select e.valore, e.posizione
    from jsonb_array_elements(p_calciatori) with ordinality as e (valore, posizione)
  loop
    v_numero := case
      when jsonb_typeof(v_elemento) = 'object' and v_elemento->>'riga' ~ '^[0-9]{1,6}$'
        then (v_elemento->>'riga')::integer
      else v_posizione::integer
    end;

    if jsonb_typeof(v_elemento) <> 'object' then
      raise exception 'Riga %: servono 4 campi separati da «;» (nome;cognome;ruolo;squadra)', v_numero
        using errcode = '22023';
    end if;

    v_nome    := btrim(coalesce(v_elemento->>'nome', ''));
    v_cognome := btrim(coalesce(v_elemento->>'cognome', ''));
    v_ruolo   := lower(btrim(coalesce(v_elemento->>'ruolo', '')));
    v_squadra := btrim(coalesce(v_elemento->>'squadra', ''));

    if char_length(v_nome) not between 1 and 50 or char_length(v_cognome) not between 1 and 50 then
      raise exception 'Riga %: nome e cognome devono avere da 1 a 50 caratteri', v_numero
        using errcode = '22023';
    end if;

    if v_ruolo not in ('portiere', 'difensore', 'centrocampista', 'attaccante') then
      raise exception 'Riga %: il ruolo deve essere portiere, difensore, centrocampista o attaccante', v_numero
        using errcode = '22023';
    end if;

    if char_length(v_squadra) not between 1 and 60 then
      raise exception 'Riga %: la squadra deve avere da 1 a 60 caratteri', v_numero
        using errcode = '22023';
    end if;

    v_squadra_id := (v_squadre->>lower(v_squadra))::integer;
    if v_squadra_id is null then
      raise exception 'Riga %: la squadra «%» non esiste', v_numero, v_squadra
        using errcode = '22023';
    end if;

    v_numeri     := v_numeri     || v_numero;
    v_nomi       := v_nomi       || v_nome;
    v_cognomi    := v_cognomi    || v_cognome;
    v_ruoli      := v_ruoli      || v_ruolo;
    v_id_squadre := v_id_squadre || v_squadra_id;
  end loop;

  -- 2. lo stesso calciatore due volte nel listone: si indica la seconda riga
  select l.numero, l.nome, l.cognome, l.prima
  into v_doppione
  from (
    select u.numero, u.nome, u.cognome,
           first_value(u.numero) over (partition by lower(u.nome), lower(u.cognome) order by u.ordine) as prima,
           row_number() over (partition by lower(u.nome), lower(u.cognome) order by u.ordine) as volta
    from unnest(v_numeri, v_nomi, v_cognomi) with ordinality as u (numero, nome, cognome, ordine)
  ) l
  where l.volta = 2
  order by l.numero
  limit 1;

  if found then
    raise exception 'Riga %: il calciatore % % è già presente nel listone alla riga %',
      v_doppione.numero, v_doppione.nome, v_doppione.cognome, v_doppione.prima
      using errcode = '22023';
  end if;

  -- 3. nome e cognome devono indicare al più un calciatore già registrato
  select u.numero, u.nome, u.cognome, null::integer as prima
  into v_doppione
  from unnest(v_numeri, v_nomi, v_cognomi) as u (numero, nome, cognome)
  join public.calciatore c
    on lower(c.nome) = lower(u.nome) and lower(c.cognome) = lower(u.cognome)
  group by u.numero, u.nome, u.cognome
  having count(*) > 1
  order by u.numero
  limit 1;

  if found then
    raise exception 'Riga %: nel sistema ci sono più calciatori di nome % %',
      v_doppione.numero, v_doppione.nome, v_doppione.cognome
      using errcode = '22023';
  end if;

  -- 4. aggiornamento dei calciatori già presenti, solo se qualcosa cambia
  --    (anche la grafia di nome e cognome, che segue il listone ufficiale)
  update public.calciatore c
  set nome = u.nome, cognome = u.cognome, ruolo = u.ruolo, squadra_id = u.squadra_id
  from unnest(v_nomi, v_cognomi, v_ruoli, v_id_squadre) as u (nome, cognome, ruolo, squadra_id)
  where lower(c.nome) = lower(u.nome) and lower(c.cognome) = lower(u.cognome)
    and (c.nome, c.cognome, c.ruolo, c.squadra_id) is distinct from (u.nome, u.cognome, u.ruolo, u.squadra_id);
  get diagnostics v_aggiornati = row_count;

  -- 5. inserimento dei calciatori nuovi
  insert into public.calciatore (nome, cognome, ruolo, squadra_id)
  select u.nome, u.cognome, u.ruolo, u.squadra_id
  from unnest(v_nomi, v_cognomi, v_ruoli, v_id_squadre) with ordinality as u (nome, cognome, ruolo, squadra_id, ordine)
  where not exists (
    select 1 from public.calciatore c
    where lower(c.nome) = lower(u.nome) and lower(c.cognome) = lower(u.cognome)
  )
  order by u.ordine;
  get diagnostics v_aggiunti = row_count;

  return jsonb_build_object(
    'aggiunti', v_aggiunti,
    'aggiornati', v_aggiornati,
    'invariati', cardinality(v_numeri) - v_aggiunti - v_aggiornati
  );
end;
$$;

revoke execute on function public.aggiorna_listone(jsonb) from public, anon;
grant execute on function public.aggiorna_listone(jsonb) to authenticated;
