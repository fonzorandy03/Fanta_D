-- Struttura: tabelle, RLS e permessi di base
-- Si esegue con: npx supabase test db

begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select tables_are('public', array[
  'girone', 'squadra', 'utente', 'calciatore', 'partita', 'prestazione',
  'lega', 'regolamento', 'partecipazione', 'invito', 'giornata_di_lega',
  'selezione', 'scheda_di_giornata', 'schieramento', 'notifica', 'segnalazione', 'conversazione', 'messaggio'
]::name[], 'ci sono esattamente le 18 tabelle dello schema');

select ok(
  (select bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'),
  'la RLS è attiva su tutte le tabelle');

select ok(exists (select 1 from pg_views where schemaname = 'public' and viewname = 'classifica_di_lega'),
  'esiste la vista classifica_di_lega');

select ok(to_regprocedure('public.crea_lega(varchar, smallint, numeric, numeric, numeric)') is not null,
  'esiste la funzione crea_lega');

select ok(to_regprocedure('public.invia_invito(uuid, varchar)') is not null,
  'esiste la funzione invia_invito');

select ok(not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'utente' and cmd = 'DELETE'),
  'NON esiste una policy di delete su utente (si elimina da Auth)');

select ok(not has_table_privilege('authenticated', 'public.utente', 'DELETE'),
  'un utente autenticato NON può cancellare righe di utente');

select ok(not has_table_privilege('authenticated', 'public.invito', 'INSERT'),
  'un utente autenticato NON può inserire inviti direttamente');

select ok(not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'v')
      and (has_table_privilege('anon', c.oid, 'SELECT') or has_table_privilege('anon', c.oid, 'INSERT')
        or has_table_privilege('anon', c.oid, 'UPDATE') or has_table_privilege('anon', c.oid, 'DELETE'))),
  'chi non è autenticato NON ha permessi su nessuna tabella o vista');

select ok(not has_function_privilege('anon', 'public.crea_lega(varchar, smallint, numeric, numeric, numeric)', 'EXECUTE'),
  'chi non è autenticato NON può chiamare crea_lega');

select ok(not has_function_privilege('anon', 'public.invia_invito(uuid, varchar)', 'EXECUTE'),
  'chi non è autenticato NON può chiamare invia_invito');

select ok(not has_function_privilege('authenticated', 'public.invia_invito(uuid, varchar)', 'EXECUTE'),
  'un utente autenticato NON può chiamare invia_invito');

select * from finish();
rollback;
