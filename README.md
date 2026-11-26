<p align="center">
  <img src="docs/img/logo.png" alt="FantaD" width="360">
</p>

# FantaD

FantaD è un'app mobile di fantacalcio dedicata alla Serie D, per Android e iOS. Ogni utente può creare una lega, invitare gli amici e sfidarsi giornata dopo giornata: si compila la scheda sulle partite scelte, il punteggio viene calcolato in base al regolamento della lega e la classifica si aggiorna. Ognuno può anche scegliere la propria squadra del cuore.

Progetto del team FantaD, da consegnare il 9 dicembre 2026.

## Tecnologie

- App: Expo (React Native), con TypeScript
- Backend e database: Supabase (PostgreSQL)

## Cartelle

| Cartella | Contenuto |
|---|---|
| `app/` | L'app Expo |
| `supabase/` | Backend e database |
| `docs/` | Documenti di progetto (RAD, SDD, verbali, guide) |

## Primo avvio

Ti servono [Git](https://git-scm.com) e Node 22.

**1. Scarica il progetto**

```bash
git clone https://github.com/fonzorandy03/Fanta_D.git
cd Fanta_D/app
npm install
```

**2. Aggiungi il file `.env`**

Chiedilo ai PM e mettilo nella cartella `app/`. Dentro ci sono due valori:

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

**3. Avvia l'app** (sempre dalla cartella `app/`)

```bash
npx expo start
```

Scansiona il codice QR con Expo Go sul telefono, oppure premi `a` per l'emulatore Android o `i` per il simulatore iOS (solo su Mac).

L'app è già collegata al database. Non serve installare altro.

## Scaricare gli aggiornamenti

Dalla cartella `Fanta_D`:

```bash
git switch main
git pull
cd app
npm install
```

## Come si lavora

1. Crea un ramo per la tua story, per esempio `US_FD_05-modifica-profilo`. Su `main` non si fa push.
2. Prima di caricare il lavoro, controlla dalla cartella `app/`:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   ```
3. Carica il ramo e apri una pull request. Il titolo inizia con l'ID della story.
4. La pull request si unisce a `main` quando i controlli automatici sono verdi e un compagno l'ha approvata.

## Database

Il database è **uno solo, comune a tutti**. Nel codice si usa così:

```ts
import { supabase } from '@/lib/supabase';
```

Per creare o modificare le tabelle si scrive una **migrazione** (un file SQL). Non si cambiano mai a mano dal pannello di Supabase.

1. Dalla cartella `Fanta_D` crea il file:
   ```bash
   npm install
   npx supabase migration new nome_della_modifica
   ```
2. Scrivi l'SQL nel file creato in `supabase/migrations/`. In ogni tabella attiva la Row Level Security e scrivi le regole di accesso.
3. Apri la pull request. Dopo il merge su `main`, la modifica arriva sul database comune.

Un file già unito a `main` non si modifica: se ne crea uno nuovo.

**Consigliato:** prova la migrazione prima della pull request. Con [Docker](https://www.docker.com/products/docker-desktop/) avviato: `npx supabase start`, poi `npx supabase db reset`.
