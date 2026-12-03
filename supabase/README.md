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
