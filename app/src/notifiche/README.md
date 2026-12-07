# Gestione Notifiche

La campanella della Home apre l’elenco `/notifiche`. Il pallino indica che ci sono
notifiche non lette. Toccando un messaggio, il destinatario lo segna come letto.

Inviti, richieste di adesione, esiti e pubblicazione dei punteggi generano
notifiche dalle relative operazioni del database. Le regole di accesso limitano
la lettura e l’aggiornamento al destinatario.

Per il collaudo, usa account distinti su Supabase di test. Approva una richiesta
o pubblica una giornata come Presidente e apri le notifiche come destinatario.
Verifica la presenza del pallino sulla Home, segna i messaggi come letti e torna
alla Home. Con un utente estraneo, verifica che i messaggi non siano visibili.
