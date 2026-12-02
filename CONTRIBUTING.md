# Contribuire a FantaD

Questa guida spiega come lavoriamo sulla repository: come nominare branch e commit, cosa controllare prima di una pull request e come segnalare un problema. Per installare il progetto e avviare l'app segui il [README](README.md).

## Flusso di lavoro

1. Prendi una story (`US_FD_NN`) o una card (`TK_FD_NN`) e assegnatela.
2. Parti da `main` aggiornato e crea il tuo branch.
3. Lavora e fai commit piccoli e frequenti.
4. Prima di caricare il lavoro, lancia lint, typecheck e test.
5. Fai il push del branch e apri una pull request verso `main`.
6. La pull request viene unita quando la CI è verde e un compagno l'ha approvata.

Su `main` non si fa mai push diretto, e non si usa mai `git push --force`.

## Branch

Ogni story o card ha il suo branch, che si chiama con l'ID seguito da una breve descrizione in minuscolo, con le parole separate da trattini:

```
US_FD_05-modifica-profilo
TK_FD_23-readme-moduli
```

```bash
git switch main
git pull
git switch -c US_FD_05-modifica-profilo
```

## Commit

Il messaggio inizia con l'ID della story o della card, seguito da una breve descrizione in italiano di cosa hai fatto:

```
US_FD_05: validazione del nome utente
TK_FD_19: sezione database nel README
```

Fai un commit ogni volta che un pezzo funziona. Prima di `git add`, controlla con `git status` che non ci siano file `.env` o chiavi.

## Prima della pull request

Dalla cartella `app/`:

```bash
npm run lint
npm run typecheck
npm test
```

Sono gli stessi controlli che la CI esegue su ogni pull request: se uno fallisce in locale, fallirà anche su GitHub.

## Pull request

- Il titolo inizia con l'ID della story, per esempio `US_FD_05: modifica del profilo`.
- Compila il modulo proposto da GitHub: story, cosa cambia e la checklist della Definition of Done.
- Tieni la pull request piccola: una story o una card per pull request.
- Chiedi la revisione a un compagno. Se ti chiede modifiche, correggi sullo stesso branch e fai `git push`: la pull request si aggiorna da sola.

## Regole del codice

- Usa i nomi dei documenti di progetto (RAD e SDD in `docs/`) per classi, tabelle e funzioni.
- Scrivi un test per ogni caso del task: Jest per l'app, `deno test` per le funzioni Supabase, pgTAP per il database.
- Non aggiungere librerie senza l'ok dei PM. Nell'app installale con `npx expo install`.
- Il database si modifica solo con una migrazione in `supabase/migrations/`, con la Row Level Security attiva su ogni tabella. Una migrazione già unita a `main` non si modifica: se ne crea una nuova.
- Se usi un agente AI, fagli leggere [`app/AGENTS.md`](app/AGENTS.md) e approva il suo piano prima che scriva codice.
- I segreti restano fuori dalla repository: niente `.env`, chiavi o password nei commit, e la chiave `service_role` di Supabase non va mai nell'app.

## Segnalare un bug

Apri una issue su GitHub e indica:

- cosa stavi facendo e su quale dispositivo (Android, iOS o web);
- cosa è successo e cosa ti aspettavi;
- i passi per riprodurre il problema;
- il messaggio d'errore completo o uno screenshot.

Se hai committato per sbaglio una chiave o un file `.env`, avvisa subito i PM: la chiave va cambiata.
