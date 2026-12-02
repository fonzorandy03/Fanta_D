# FantaD – Repository e pipeline CI/CD

Ticket **TK_FD_22** (categoria "Repo e pipeline").

Stato verificato il 1° dicembre 2026 sul commit `5ed93da` di `main`.

| Etichetta | Significato |
|---|---|
| **Esiste** | Verificato nella repository |
| **Da predisporre** | Non c'è ancora: lo creano i ticket successivi |
| **Proposta** | Scelta suggerita, da approvare |
| **Da verificare** | Non controllabile dalla repository |

I codici `P01`, `P02`, … rimandano ai [punti aperti](#10-punti-aperti-e-rischi).

## 1. Scopo e ambito

Questo documento descrive la repository e le pipeline di FantaD, per poterle implementare nei ticket successivi.

**Copre:** branch e trigger, CI, build e distribuzione, database Supabase, segreti, regole di merge, preparazione della repository.

**Non copre:** la scrittura dei workflow YAML, il codice dell'app, le modifiche alle configurazioni, la scrittura dei test dei casi d'uso.

La guida *FantaD – Come lavoriamo* (in `docs/doc utili/training/`) dice che la CD (pubblicazione automatica) **per ora non serve**. La [sezione 4](#4-pipeline-di-build-e-distribuzione) prepara quindi build e distribuzione **manuali**.

### Requisiti di riferimento

| Requisito | Effetto su repository e pipeline |
|---|---|
| FD-RNF-07 (disponibilità ≥ 95%) | Modifiche al database e rilasci lontano dalle giornate di campionato |
| FD-RNF-08 (manutenibilità, codice documentato) | Lint, typecheck, test, PR piccole e revisione. La CI non controlla la documentazione del codice: lo fa il revisore |
| FD-RNF-09 (Android, iOS, browser) | Secondo l'SDD: almeno le ultime due versioni di Android e iOS; Chrome, Firefox, Edge e Safari. La CI attuale non lo verifica: servono prove manuali |

## 2. Strategia di branch e trigger

Flusso: un task, un branch, una PR piccola verso `main`. Su `main` non si fa push diretto. Il nome dei branch non è ancora uniforme (vedi [11.3](#113-nomi-di-branch-e-commit), `P01`).

| Evento | Cosa parte | Stato |
|---|---|---|
| Pull request (il workflow non filtra il branch di destinazione) | CI | **Esiste** |
| Push su `main` (anche il merge di una PR) | CI | **Esiste** |
| Push su un branch senza PR | Niente | **Esiste** |
| Merge su `main` con nuove migrazioni | Secondo il `README.md` la modifica arriva sul database comune. In `.github/` non c'è nulla che lo faccia | **Da verificare** (`P02`) |
| Build mobile e pubblicazione web | Avvio manuale | **Proposta** |
| Tag di versione `vX.Y.Z` | Segna la versione rilasciata, senza automazioni. Oggi non ci sono tag | **Proposta** (`P03`) |

## 3. Pipeline CI (su pull request)

**Esiste:** `.github/workflows/ci.yml`, workflow `CI`, con un job chiamato `App (lint e test)` su `ubuntu-latest`. I comandi `run` vengono eseguiti in `app/`.

### 3.1 Step

| # | Step | Comando o action | Scopo | Fallisce se | Stato |
|---|---|---|---|---|---|
| 1 | Checkout | `actions/checkout@v4` | Scarica il codice | Il checkout non riesce | Esiste |
| 2 | Setup Node | `actions/setup-node@v4` con `node-version-file: .nvmrc` (Node 22) | Stessa versione major per tutte le esecuzioni | La versione non è installabile | Esiste |
| 3 | Cache npm | `cache: npm`, `cache-dependency-path: app/package-lock.json` (nello step 2) | Velocizza l'installazione | — | Esiste |
| 4 | Installazione | `npm ci` | Installa le versioni del lockfile | `package.json` e lockfile non sono allineati, o l'installazione dà errore | Esiste |
| 5 | Lint | `npm run lint --if-present` (`expo lint`) | Controlla il codice con le regole di `eslint-config-expo` | Il lint segnala errori | Esiste |
| 6 | Typecheck | `npm run typecheck` (`tsc --noEmit`) | Controlla i tipi (`strict: true`) | C'è un errore di tipo | Esiste |
| 7 | Test | `npm test --if-present -- --passWithNoTests` (`jest`, preset `jest-expo`) | Esegue i test Jest | Un test fallisce | Esiste |
| 8 | Export web | `npx expo export --platform web` | Verifica che il bundle web si generi | L'export termina con errore | **Da predisporre** |

La guida elenca anche la **build** tra i controlli della CI. In `app/package.json` non c'è uno script `build` e il workflow non esegue export né build.

### 3.2 Riprodurre la CI in locale

```bash
cd app
npm ci
npm run lint
npm run typecheck
npm test
npx expo export --platform web   # non ancora nella CI
```

Esito della prova del 1° dicembre 2026, su una copia di `app/` senza `.env`, in un percorso senza caratteri speciali, con **Node 26** (non 22):

- lint, typecheck e test: superati;
- export web: completato sia senza variabili sia con valori segnaposto. In `dist/` crea `client/` e `server/`. Al termine stampa `Something prevented Expo from exiting, forcefully exiting now.`

Da sapere:

- L'export riuscito senza variabili **non garantisce** che riuscirà in futuro. Nessun file di `app/src/` importa ancora `src/lib/supabase.ts`, che lancia un errore se le due variabili mancano. Lo step 8 va riprovato quando le schermate useranno Supabase.
- In un percorso che contiene `IS (3 anno)/Progetto "FantaD"` il lint ha dato errori `import/no-unresolved` sugli import `@/...`, assenti sulla copia. Usare un percorso senza virgolette e parentesi.

### 3.3 Test

- **Esiste** un solo test, `app/__tests__/ambiente.test.tsx`, che controlla l'ambiente di test.
- **Da predisporre:** i test unitari della logica pura (per esempio il calcolo dei punteggi, quando ci sarà). Con Jest vengono eseguiti dallo step 7, senza uno script separato.
- La guida chiede un test per ogni test frame, con il codice (`TF01`, …) nel nome o nel commento. La cartella `docs/test/` non esiste. La CI non controlla che tutti i frame siano coperti: lo fa il revisore.

### 3.4 Da predisporre nella CI

| Intervento | Motivo | Stato |
|---|---|---|
| Aggiungere lo step 8 | Allineare la CI alla guida e individuare errori di bundle | Proposta |
| Togliere `--if-present` da lint e test | Oggi, se lo script viene rimosso o rinominato, lo step passa comunque | Proposta |
| Togliere `--passWithNoTests` | Oggi la CI passa anche se Jest non trova test | Proposta |
| Aggiungere `permissions: contents: read` | Dare al workflow solo i permessi di lettura | Proposta |
| Job per il database | Vedi [sezione 5](#5-database-e-supabase) | Proposta |
| Job `deno test` per le Edge Functions | Le cartelle in `supabase/functions/` contengono solo `.gitkeep`; la CI non installa Deno | Da fare quando ci sarà codice |

## 4. Pipeline di build e distribuzione

### 4.1 Stato attuale

| Elemento | Stato |
|---|---|
| `eas.json` | Non esiste |
| EAS CLI tra le dipendenze | Non presente |
| `ios.bundleIdentifier` e `android.package` in `app/app.json` | Non presenti: vanno decisi (`P05`) |
| Workflow di build o pubblicazione | Non esistono |
| Progetto e account Expo del team | Da verificare (`P04`) |
| `expo-dev-client` (serve per le development build) | Non tra le dipendenze |
| Cartelle `ios/` e `android/` | Non presenti. Secondo `AGENTS.md` sono generate: non si creano né si modificano a mano |

### 4.2 Build mobile con EAS Build

**Da predisporre.** Comandi, da `app/`:

```bash
npx eas-cli@latest build:configure                                  # crea eas.json
npx eas-cli@latest build --platform android --profile preview       # build di test
npx eas-cli@latest build --platform android --profile production    # build per lo store
```

Per iOS si usa `--platform ios`; requisiti e costi dell'account Apple sono da verificare (`P07`).

| | Test | Produzione |
|---|---|---|
| Profilo EAS (proposta) | `preview` | `production` |
| Distribuzione | Interna, per il team | Store |
| Ambiente delle variabili EAS | `preview` | `production` |
| Quando (proposta) | Su richiesta, per provare una versione | Solo per un rilascio approvato dai PM |

- Il profilo si collega alle variabili con il campo `environment` di `eas.json`.
- Per usare EAS in CI serve il segreto `EXPO_TOKEN` e il flag `--non-interactive`. Per ora si propone di non farlo.
- `AGENTS.md`: una libreria con codice nativo non inclusa in Expo Go richiede una development build.

Fonti: [configurazione](https://docs.expo.dev/build/setup/), [`eas.json`](https://docs.expo.dev/build/eas-json/), [EAS in CI](https://docs.expo.dev/build/building-on-ci/).

### 4.3 Web

In `app/app.json` c'è `web.output: "server"`:

| Valore di `web.output` | Serve un server per l'hosting? |
|---|---|
| `server` (attuale) | Sì (per esempio EAS Hosting) |
| `static` | No, se le API routes non sono abilitate |
| `single` | No |

Con la configurazione attuale l'export **non è un sito solo statico**, e questo va confrontato con la scelta "nessun server custom". Per un export statico bisogna cambiare `web.output`: è una modifica di configurazione, fuori da questo ticket (`P06`). Prima di cambiarla, controllare anche le rotte dinamiche, che con `static` richiedono `generateStaticParams`.

```bash
npx expo export --platform web   # genera dist/
npx expo serve                   # prova locale
npx eas-cli@latest deploy        # solo se si sceglie EAS Hosting
```

| | Test | Produzione |
|---|---|---|
| Hosting | Da decidere (`P06`) | Da decidere (`P06`) |
| Variabili | Di test | Di produzione |

Fonti: [pubblicazione web](https://docs.expo.dev/guides/publishing-websites/), [rendering statico](https://docs.expo.dev/router/web/static-rendering/).

### 4.4 Ambienti

Il `README.md` dice che il database è **uno solo, comune a tutti**. Oggi quindi build di test e di produzione userebbero gli stessi dati. Per separarle serve un secondo progetto Supabase (`P08`). In alternativa i PM accettano il database unico, sapendo che le prove modificano i dati reali.

### 4.5 Decisioni dei PM

- Usare Expo anche per pubblicare il web, e con quale hosting. L'SDD cita una versione web, ma non indica dove ospitarla.
- Account Expo, piano e responsabile delle build.
- Pubblicazione sugli store: sì o no, con quali account.
- Chi autorizza un rilascio.

## 5. Database e Supabase

L'SDD (§4) dice: *"Lo schema del database è definito e mantenuto direttamente su Supabase"*. Il `README.md` precisa il metodo: le tabelle si creano e si modificano **solo con migrazioni SQL**, mai a mano dal pannello. Le migrazioni sono la copia versionata dello schema (`P09`).

### 5.1 Stato attuale

| Elemento | Stato |
|---|---|
| CLI Supabase | **Esiste**: versione `3.4.0` nel `package.json` della radice |
| Configurazione locale | `supabase/config.jsonc`, con PostgreSQL 17. La versione del database remoto è da verificare |
| `supabase/migrations/` | Solo `.gitkeep`: nessuna migrazione |
| `supabase/tests/database/` | Solo `.gitkeep`: nessun test |
| `supabase/seed.sql` | Solo commenti: nessun dato |
| Applicazione delle migrazioni al database comune | Da verificare (`P02`) |
| Job CI per il database | Non esiste |

### 5.2 Modificare lo schema

Dalla radice. I comandi `start`, `reset`, `lint` e `test` agiscono sul database locale e richiedono Docker. Non sono stati eseguiti per questo documento.

```bash
npm ci
npx supabase migration new nome_della_modifica
# scrivere l'SQL nel file creato in supabase/migrations/
npx supabase start
npx supabase db reset    # ricrea il database locale: migrazioni + seed.sql
npx supabase db lint     # cerca errori di tipo nello schema
npx supabase test db     # esegue i test pgTAP, quando ci saranno
```

Regole (dal `README.md`):

- in ogni tabella si attiva la Row Level Security e si scrivono le regole di accesso;
- una migrazione già unita a `main` **non si modifica**: se ne crea una nuova;
- la modifica passa da una PR.

### 5.3 Controllo delle policy RLS

| Controllo | Come | Automatizzabile |
|---|---|---|
| Le migrazioni si applicano da zero | `db reset` su un database locale in CI | Sì (da predisporre) |
| Errori di tipo nello schema | `db lint` | Sì (da predisporre). **Non** dimostra che le policy siano corrette |
| RLS attiva su ogni tabella | Test pgTAP che fallisce se una tabella esposta non ha la RLS | Sì (da scrivere) |
| Permessi di ogni ruolo (Fanta-Allenatore, Presidente di Lega, Amministratore di Sistema) e accesso alle leghe private | Test pgTAP con casi permessi e **negati** | Sì (da scrivere) |
| Le policy rispettano i casi d'uso | Revisione della PR | No |
| Migrazioni che cancellano o trasformano dati | Revisione, approvazione dei PM e copia dei dati | No |

### 5.4 Applicazione al database comune

Finché `P02` non è chiarito, non dare per scontato che il merge applichi la migrazione. Dopo il merge si controlla che sia stata applicata.

Regole proposte:

- applicare le migrazioni **fuori dai giorni di campionato** (FD-RNF-07). Se il merge le applica in automatico, la regola vale per il merge;
- definire chi può applicarle e come si ripristinano i dati. La disponibilità dei backup dipende dal piano Supabase: da verificare (`P10`);
- correggere una migrazione sbagliata con una nuova migrazione.

La CI non misura la disponibilità del 95%: il monitoraggio è da decidere (`P11`).

## 6. Segreti e variabili d'ambiente

> **Divieto:** non committare mai `.env`, `.env.local`, chiavi segrete, token, password o file di credenziali. La chiave `service_role` (o segreta) e la password del database non vanno **mai** nell'app né nella repository, e non vanno mai date a un agente AI.

Le variabili `EXPO_PUBLIC_*` vengono scritte nel bundle dell'app: **chiunque può leggerle**. Possono contenere solo l'URL e la chiave publishable (o anon). La protezione dei dati dipende dalle policy RLS.

La colonna "Accesso" è una **proposta** (`P12`).

### 6.1 Nomi presenti nella repository

| Nome | Segreto | Dove va configurato | Accesso |
|---|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | No | `app/.env`; variabili EAS; variabile di GitHub Actions se lo step 8 la richiede | Team; PM per EAS e GitHub |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No (pubblica) | Come sopra | Come sopra |
| `SUPABASE_URL` | No | `supabase/.env.local`, per i test in locale | Chi sviluppa il backend |
| `SUPABASE_ANON_KEY` | No (pubblica) | `supabase/.env.local` | Chi sviluppa il backend |

Segnaposto per `app/.env`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=[url-del-progetto]
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=[chiave-publishable]
```

- **File locale dell'app:** il progetto usa `app/.env` (`README.md`, `app/.env.example`, messaggio di errore in `supabase.ts`). Anche `.env.local` è escluso da Git. Nessuno dei due si committa.
- **EAS Build:** i file `.env` ignorati da Git non sono disponibili nei job remoti. Le variabili si impostano negli ambienti EAS, con visibilità *plain text* o *sensitive*. La visibilità *secret* non è utilizzabile dal codice dell'app ([documentazione](https://docs.expo.dev/eas/environment-variables/)).
- `supabase/config.jsonc` richiama con `env(...)` anche altre variabili (per esempio `OPENAI_API_KEY` e le chiavi S3). Nessun valore è nel file. Se servano è da verificare.

### 6.2 Nomi da aggiungere solo se si automatizza

| Nome | A cosa serve | Dove | Accesso |
|---|---|---|---|
| `EXPO_TOKEN` | EAS in CI | GitHub Secrets | Solo PM |
| `SUPABASE_ACCESS_TOKEN` | CLI Supabase in CI (nome da verificare) | GitHub Secrets | Solo PM |
| `SUPABASE_DB_PASSWORD` | Migrazioni in CI (nome da verificare) | GitHub Secrets | Solo PM |
| Chiave `service_role` o segreta | Solo codice lato Supabase, se serve | Segreti di Supabase (da verificare), **mai** `EXPO_PUBLIC_*` | Solo PM |

Se un segreto finisce in un commit, anche non ancora pubblicato: **avvisare subito i PM**. La chiave va cambiata: cancellare il file non basta.

## 7. Quality gate e branch protection

Le regole configurate oggi su GitHub **non si vedono dalla repository**: da verificare (`P13`). La guida dice che i PM configurano `main` perché non si possa unire nulla senza CI verde e approvazione.

### Regole proposte per `main`

| Regola | Proposta |
|---|---|
| Merge solo tramite pull request | Sì |
| Check obbligatorio | `App (lint e test)`, che comprenderà l'export web. I job del database si aggiungono quando esistono |
| Review richieste | 1 approvazione, di un compagno diverso dall'autore |
| Nuovi commit dopo l'approvazione | Annullano l'approvazione |
| Branch aggiornato con `main` prima del merge | Sì |
| Conversazioni risolte prima del merge | Sì |
| Force push e cancellazione di `main` | Vietati |
| Chi esegue il merge | I PM, come indica la guida |

La disponibilità di queste regole dipende dal tipo di repository e dal piano GitHub: da verificare. Se il nome del job cambia, va aggiornato anche il check obbligatorio.

**La CI verde non basta.** Il revisore controlla anche: file fuori dal task, nuove librerie, nomi diversi dai documenti, un test per ogni test frame, test esistenti modificati, gestione di errori e casi limite, comprensione del codice.

## 8. Struttura dei file prevista

Da creare o modificare nei ticket successivi. **Questo ticket crea solo `docs/PIPELINE.md`.**

| File | Azione | Descrizione |
|---|---|---|
| `.github/workflows/ci.yml` | Modificare (esiste) | Interventi della sezione 3.4 |
| `.github/workflows/database.yml` | Creare (proposta) | Verifica migrazioni, lint e test pgTAP su database locale |
| `app/eas.json` | Creare | Profili di build `preview` e `production` |
| `app/app.json` | Modificare | Identificativi Android e iOS; `web.output` secondo `P06` |
| `supabase/tests/database/[nome].sql` | Creare | Test pgTAP su RLS e permessi |
| `supabase/migrations/[timestamp]_[nome].sql` | Creare | Modifiche allo schema |
| `docs/test/[nome file]` | Creare | Test frame dei casi d'uso |
| `.gitignore` | Modificare | Esclusione dei file di credenziali (11.2) |
| `CONTRIBUTING.md` | Unire | Convenzioni (in revisione nel branch di TK_FD_20) |
| `.github/pull_request_template.md` | Aggiornare | Modulo PR (in lavorazione nel branch di TK_FD_21) |
| `.github/ISSUE_TEMPLATE/task.yml` | Unire | Modulo delle issue (TK_FD_21) |
| `.github/ISSUE_TEMPLATE/config.yml` | Unire | Disattiva le issue vuote (TK_FD_21) |

## 9. Checklist di implementazione

In ordine di priorità.

### P1 – Proteggere `main`

- [ ] Decidere la convenzione per branch, commit e titoli delle PR (`P01`)
- [ ] Completare e unire TK_FD_20 e TK_FD_21, dopo averli resi coerenti tra loro
- [ ] Verificare e configurare le regole di `main` (`P13`)
- [ ] Rendere più severi i controlli di lint e test in `ci.yml`
- [ ] Escludere in `.gitignore` i file di credenziali

### P2 – Database

- [ ] Chiarire come le migrazioni arrivano sul database comune (`P02`)
- [ ] Definire responsabile, finestra di applicazione, backup e ripristino (`P10`)
- [ ] Insieme alla prima tabella, scrivere i test pgTAP sulla RLS
- [ ] Creare il job CI per il database

### P3 – Completare la CI

- [ ] Aggiungere l'export web e provarlo con Node 22
- [ ] Configurare le variabili pubbliche in GitHub Actions, se l'export le richiede
- [ ] Aggiungere i test della logica pura insieme al codice
- [ ] Aggiungere `deno test` insieme alla prima Edge Function

### P4 – Build e distribuzione

- [ ] Decidere ambienti di test e produzione (`P08`)
- [ ] Decidere hosting web e `web.output` (`P06`)
- [ ] Decidere account Expo e identificativi dell'app (`P04`, `P05`)
- [ ] Creare `eas.json` e le variabili EAS
- [ ] Fare una build Android di prova
- [ ] Decidere come gestire iOS e gli store (`P07`)
- [ ] Definire prove manuali su dispositivi e browser (FD-RNF-09)

## 10. Punti aperti e rischi

### 10.1 Decisioni e verifiche

| ID | Punto aperto |
|---|---|
| `P01` | Nomi di branch, commit e PR: le fonti non concordano (11.3) |
| `P02` | Chi o cosa applica le migrazioni al database comune dopo il merge? Controllare le integrazioni nelle impostazioni di GitHub e Supabase |
| `P03` | Usare tag di versione per i rilasci? |
| `P04` | Quale account o organizzazione Expo? Chi gestisce le build? |
| `P05` | Quali `android.package` e `ios.bundleIdentifier`? |
| `P06` | Il web va pubblicato? Con quale hosting? Mantenere `web.output: "server"` o passare a un export statico? |
| `P07` | Si distribuisce su iOS e sugli store? Chi ha gli account? |
| `P08` | Serve un progetto Supabase di test separato dalla produzione? |
| `P09` | L'SDD §4 non cita le migrazioni: va allineato al `README.md`? L'SDD indica inoltre JavaScript per il front-end, mentre la repository usa TypeScript |
| `P10` | Backup e ripristino del database: cosa offre il piano Supabase in uso? |
| `P11` | Come si misura la disponibilità ≥ 95%? Chi pianifica la manutenzione e con quale calendario di campionato? |
| `P12` | Chi può accedere a GitHub Secrets, EAS e pannello Supabase? |
| `P13` | Quali regole sono già attive su `main`? |
| `P14` | La guida cita `npm run dev`, `docs/rad/uc/`, `docs/modelli/` e un `AGENTS.md` letto nella cartella del progetto. Qui lo script `dev` e le due cartelle non esistono e il file è in `app/AGENTS.md`. Va aggiornata la guida o la repository? |

### 10.2 Rischi e limiti

| Rischio | Dettaglio | Cosa fare |
|---|---|---|
| Quota EAS | Il piano gratuito offre un numero limitato di build a bassa priorità, con rinnovo mensile. Esaurita la quota, si aspetta il rinnovo ([documentazione](https://docs.expo.dev/billing/plans/)). I numeri esatti sono da verificare | Build solo quando servono, non a ogni PR |
| Tempi di build | Non misurati. Le build a bassa priorità possono attendere in coda | Non programmare build a ridosso di una consegna |
| Database unico | Una migrazione sbagliata ha effetto su tutti | Prova locale, revisione, `P08` e `P10` |
| CI senza controlli reali | C'è un solo test, di ambiente | Test insieme a ogni caso d'uso |
| Dipendenze | `npm audit` in `app/` ha segnalato 21 vulnerabilità (20 moderate, 1 critica in `cross-spawn`, dipendenza indiretta) | Valutare in un ticket dedicato; non usare `npm audit fix --force` |
| Versioni Expo | `expo-doctor` ha segnalato 7 pacchetti non allineati all'SDK | Aggiornare in una PR dedicata |
| Versione di Node | `.nvmrc` indica 22; la prova locale è stata fatta con 26 | Usare Node 22; rivedere la versione prima della fine del suo supporto |

I risultati di `npm audit` ed `expo-doctor` sono del 1° dicembre 2026 e possono cambiare.

## 11. Preparazione della repository

### 11.1 Struttura delle cartelle

```text
.
├── .github/
│   ├── workflows/ci.yml
│   └── pull_request_template.md
├── app/
│   ├── __tests__/
│   ├── assets/
│   ├── scripts/
│   └── src/
│       ├── app/          # solo schermate e layout (Expo Router)
│       ├── components/  constants/  hooks/  lib/
│       └── account/  admin/  dati-sportivi/  leghe/  notifiche/  punteggi/  schede/
├── docs/
└── supabase/
    ├── functions/        # account, admin, dati-sportivi, leghe, notifiche, punteggi, schede
    ├── migrations/
    └── tests/database/
```

Indicazioni di `app/AGENTS.md`:

- navigazione con Expo Router; le rotte stanno in `src/app/`;
- componenti, hook e utilità stanno fuori da `src/app/`;
- `ios/` e `android/` sono generate;
- le librerie si installano con `npx expo install`;
- prima di scrivere codice che usa Expo, consultare la documentazione della versione in uso (SDK 58);
- lint e typecheck prima di considerare finito un task.

Le altre cartelle dello schema sono quelle presenti nella repository.

### 11.2 `.gitignore`

Ci sono tre file: nella radice, in `app/` e in `supabase/`.

| Controllo (`git check-ignore`) | Esito |
|---|---|
| `.env.local` in radice, `app/` e `supabase/` | Escluso |
| `app/.env`, `supabase/.env` | Esclusi |
| File `.env` tracciati | Solo i due `.env.example` |
| `app/*.jks` | Escluso |
| `app/google-services.json`, `app/GoogleService-Info.plist` | **Non esclusi** |
| `app/credentials.json`, `app/service-account.json` | **Non esclusi** |
| `app/release.keystore` | **Non escluso** |

In `app/.gitignore` sono esclusi anche `*.p8`, `*.p12`, `*.key`, `*.pem` e `*.mobileprovision`.

**Da predisporre:** escludere i file di credenziali non esclusi, prima di crearli. Per i file di configurazione Firebase decidere se contengono dati da non pubblicare (da verificare). `eas.json` non è escluso ed è giusto così, purché non contenga segreti.

Il controllo riguarda i nomi dei file nello stato attuale. Non è stata fatta una ricerca di segreti nel contenuto dei file o nella cronologia.

### 11.3 Nomi di branch e commit

| Fonte | Branch | Commit e titolo PR |
|---|---|---|
| Guida *Come lavoriamo* | `ucNN-nome` | Commit `UCNN: descrizione` |
| `README.md` | `US_FD_05-modifica-profilo` | Il titolo della PR inizia con l'ID della story |
| `CONTRIBUTING.md` (non in `main`, branch di TK_FD_20) | `US_FD_NN-descrizione` o `TK_FD_NN-descrizione` | Iniziano con l'ID della story o della card |

Branch remoti il 1° dicembre 2026, oltre a `main`: `TK-FD-21-template`, `TK_FD_20-contributing`, `TK_FD_22-preparazione-pipeline`, `TK_FD_23-readme-moduli`.

**Proposta** per `P01`: seguire `CONTRIBUTING.md` per le card tecniche (`TK_FD_NN-descrizione`) e decidere se i casi d'uso usano `ucNN-nome` o `US_FD_NN-descrizione`. La regola scelta va riportata in guida, `README.md`, `CONTRIBUTING.md` e template.

### 11.4 Template di pull request e issue

- **In `main`:** esiste `.github/pull_request_template.md`, con "Story", "Cosa cambia" e "Definition of Done". Non esistono template di issue. `CONTRIBUTING.md` non è presente.
- **Non ancora in `main`:** il branch `TK-FD-21-template` contiene il modulo "Task" e una nuova versione del template PR. Un commit successivo al primo ha ripristinato la sezione "Story". La versione finale va verificata e resa coerente con `CONTRIBUTING.md`.

### 11.5 Cosa manca

| Elemento | Stato |
|---|---|
| Convenzione unica per branch e commit | Da decidere |
| `CONTRIBUTING.md` e template aggiornati | Da unire |
| Regole su `main` | Da verificare (sezione 7) |
| Esclusione dei file di credenziali | Da predisporre |
| `docs/test/` | Da predisporre |
| Controllo automatico dei segreti nei commit | Da predisporre; strumento e disponibilità da decidere |
