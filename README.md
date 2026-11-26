# FantaD

App mobile di fantacalcio per la Serie D (Android e iOS), sviluppata dal team FantaD per il corso universitario. Consegna: 9 dicembre 2026.

## Tecnologie

- App: Expo (React Native)
- Backend e database: Supabase (PostgreSQL)

## Struttura della repository

Segue l'architettura a tre livelli dell'SDD: Interfacce, Applicazione, Persistenza.

| Cartella | Contenuto |
|---|---|
| `app/` | L'app Expo. Le GUI, una cartella per sottosistema in `app/src/` |
| `supabase/functions/` | Controller, Service e DAO, una cartella per sottosistema |
| `supabase/migrations/` | Le modifiche allo schema del database |
| `supabase/tests/` | Test del database (pgTAP) |
| `docs/` | RAD, SDD e documenti di progetto |

Sottosistemi: `account`, `leghe`, `schede`, `punteggi`, `dati-sportivi`, `notifiche`, `admin`.

Nel codice i pezzi di ogni sottosistema hanno i nomi dell'SDD, per esempio `LegheGUI`, `LegheController`, `LegheService`, `LegheDAO`.

## Come far partire l'app

Serve Node 22 (la versione è nel file `.nvmrc`; con nvm basta `nvm use`).

```bash
git clone https://github.com/fonzorandy03/Fanta_D.git
cd Fanta_D/app
cp .env.example .env     # poi inserisci i valori che ti danno i PM
npm install
npx expo start
```

## Come si lavora

1. Ogni story del Product Backlog è una issue (`US_FD_nn`).
2. Si lavora su un ramo con il nome della story, per esempio `US_FD_05-modifica-profilo`. Non si fa mai push su `main`.
3. Si apre una pull request. Il titolo inizia con l'ID della story.
4. Una pull request si unisce a `main` solo con la CI verde e l'approvazione di un compagno.
5. Nessuna chiave, password o token nella repository. Mai. I valori veri si passano ai compagni in privato.

## Test

I test sono per livello dell'SDD:

| Livello | Strumento | Stato |
|---|---|---|
| Schermate (GUI) | Jest e React Native Testing Library | Pronto: dalla cartella `app/` si lancia `npm test`. I test stanno in `app/__tests__/` |
| Controller, Service e DAO | `deno test` | Da configurare con la prima Edge Function |
| Database e permessi (RLS) | pgTAP, con `supabase test db` | Da configurare con il primo schema |
| App intera | A mano, con i casi scritti | Esiti nel foglio dei test |

Prima di aprire una pull request, dalla cartella `app/`: `npm run lint` e `npm test`.
