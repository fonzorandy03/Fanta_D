# Applicazione FantaD

Applicazione mobile di FantaD, sviluppata con Expo, React Native e TypeScript. Le schermate di `src/app/` sono ancora quelle di partenza del progetto Expo. Le cartelle dei sette sottosistemi sono già predisposte per lo sviluppo.

## Avvio locale

Segui il [primo avvio nel README principale](../README.md#primo-avvio) per Node, dipendenze e configurazione di `.env`. Avvia Expo dalla cartella `app/`:

```bash
npm start
```

## Dove lavorare

| Cartella | Contenuto |
| --- | --- |
| [src/app/](src/app/) | Schermate e layout di Expo Router. |
| [src/components/](src/components/) | Componenti di interfaccia riutilizzabili. |
| [src/constants/](src/constants/) e [src/hooks/](src/hooks/) | Tema e hook condivisi. |
| [src/lib/](src/lib/) | Client Supabase condiviso, in `supabase.ts`. |
| [assets/](assets/) | Immagini e icone dell'app. |
| [__tests__/](__tests__/) | Test Jest dell'app. Al momento contiene il test di verifica dell'ambiente. |

Le cartelle di interfaccia seguono i sottosistemi del SDD:

- [Account](src/account/README.md)
- [Amministrazione e segnalazioni](src/admin/README.md)
- [Dati sportivi](src/dati-sportivi/README.md)
- [Leghe](src/leghe/README.md)
- [Notifiche](src/notifiche/README.md)
- [Punteggi e classifiche](src/punteggi/README.md)
- [Giornate e schede](src/schede/README.md)

Le route e i layout restano in `src/app/`. I componenti e gli hook dei sottosistemi si sviluppano fuori dalla cartella delle route. Per il lato server, vedi [i moduli Supabase](../supabase/functions/README.md).

## Verifiche

Dalla cartella `app/`, usa gli script definiti in [package.json](package.json):

```bash
npm run lint
npm run typecheck
npm test
```
