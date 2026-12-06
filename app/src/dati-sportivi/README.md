# Gestione Dati Sportivi

Questa cartella è riservata alla parte di interfaccia del sottosistema descritto nel [SDD](../../../docs/SDD/SDD.docx).

**Ambito previsto.** Consultazione di squadre, calciatori, partite e calendario, ricerca dei calciatori e funzioni di importazione dei dati sportivi riservate all'Amministratore.

**Stato.** Fatta la consultazione del calendario delle partite in casa (card US_FD_09, FD-RF-09, mockup FD-MU-6 e FD-MU-20). Il resto della cartella è predisposto per lo sviluppo. Le schermate instradate con Expo Router vanno in [src/app/](../app/). La cartella server corrispondente è [supabase/functions/dati-sportivi/](../../../supabase/functions/dati-sportivi/).

**Calendario delle partite in casa.**
- `validazione/calendario.ts`: funzioni pure (griglia del mese, date in italiano, messaggi).
- `dao/calendarioDao.ts`: due letture della tabella `partita` (solo in casa); nessuna funzione nel database.
- `control/ConsultazioneCalendarioControl.ts`: squadra del cuore, partite del mese e prossime partite in una sola risposta (pronto, senza squadra, errore).
- `boundary/`: `useCalendarioCasalingo` (dati), `CalendarioMese`, `CalendarioCasalingoBoundary` (route `/partite-in-casa`), `ProssimaPartitaInCasa` e `SezioneCalendarioHome` (Home).

Il calendario segue la squadra del cuore attuale: `GestioneSquadraControl.salvaSquadraCuore` segnala il cambio solo dopo un salvataggio riuscito (`account/control/SquadraCuoreCambiata.ts`) e l'hook ricarica i dati anche se la schermata resta montata in una tab.
