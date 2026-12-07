# Backend e database FantaD

| Percorso | Contenuto |
| --- | --- |
| [functions/](functions/README.md) | Cartelle dei sette sottosistemi server previsti dal SDD. |
| [migrations/](migrations/) | Cartella riservata alle migrazioni SQL. |
| [tests/database/](tests/database/) | Cartella riservata ai test del database. |
| [seed.sql](seed.sql) | File predisposto per i dati di prova del database locale. |
| [config.jsonc](config.jsonc) | Configurazione Supabase del progetto. |

Il repository contiene la configurazione iniziale e il [client condiviso dell'app](../app/src/lib/supabase.ts). Le cartelle per le migrazioni e per i test del database sono predisposte per il lavoro successivo. Lo stato del database condiviso si verifica separatamente.

Per le modifiche allo schema, segui la [procedura del team](../README.md#database). Aggiungi le migrazioni in `migrations/`, con RLS e verifiche dei permessi quando si introducono tabelle o regole di accesso. Prova le modifiche in locale o in un ambiente di test. Conserva credenziali e file `.env` fuori da Git.

## Inviti via email

L'email d'invito è spedita dal database: l'app chiama `supabase.rpc('invia_invito_email', { p_lega_id, p_email })` ([migrazione](migrations/20261207200000_invio_invito_da_database.sql)). La funzione verifica il Presidente e l'email, prenota l'invio, spedisce con una chiamata HTTP (estensione `http`) e registra invito e notifica solo se il servizio email accetta il messaggio. Non c'è nessuna funzione Edge da avviare. Il servizio email si sceglie con la tabella `privato.configurazione_inviti`, che il client non può leggere.

| Chiave | Valore |
| --- | --- |
| `modalita` | `mailpit` (locale) oppure `resend` (online) |
| `mittente` | per esempio `FantaD <inviti@fantad.local>`; online un indirizzo di un dominio verificato in Resend |
| `mailpit_url` | solo in modalità `mailpit` |
| `link_base` | inizio del link nell'email, l'id dell'invito è aggiunto in fondo; se manca è `fantad://invito/` |

Senza configurazione completa la funzione risponde `invio_fallito` e non prenota niente.

### Provare gli inviti in locale

Le email finiscono in Mailpit, <http://127.0.0.1:54324>, che parte con `npx supabase start`. La configurazione si carica a mano e va rifatta dopo ogni `npx supabase db reset`, perché il seed non la contiene:

```bash
docker exec -i supabase_db_fanta_d psql -U postgres <<'SQL'
insert into privato.configurazione_inviti (chiave, valore) values
  ('modalita',    'mailpit'),
  ('mailpit_url', 'http://supabase_inbucket_fanta_d:8025'),
  ('mittente',    'FantaD <inviti@fantad.local>'),
  ('link_base',   'http://localhost:8081/invito/')
on conflict (chiave) do update set valore = excluded.valore;
SQL
```

`link_base` vale per Expo web; da Expo Go usa `exp://<IP-del-Mac>:8081/--/invito/`. `supabase_inbucket_fanta_d` è il nome del container di Mailpit, raggiungibile dal database con la porta interna 8025. Poi accedi come Presidente e invita un utente già registrato: l'email compare in Mailpit.

### Online

Serve l'estensione `http` (la crea la migrazione) e la chiave di Resend in Vault, mai in un file della repo:

```sql
select vault.create_secret('<chiave Resend>', 'resend_api_key');
insert into privato.configurazione_inviti (chiave, valore) values
  ('modalita', 'resend'),
  ('mittente', 'FantaD <inviti@dominio-verificato>');
```

Resend riconosce lo stesso invito per 24 ore grazie alla chiave di idempotenza: un nuovo tentativo dopo un errore riusa la prenotazione.
