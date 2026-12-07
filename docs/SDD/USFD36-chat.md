# SDD – Integrazione per US_FD_36

## Ambito

FD-RF-36 introduce conversazioni a due partecipanti tra utenti con account standard. Dal profilo si accede a **Chat**. Per aprire una conversazione si usa il nome utente esatto, confrontato senza distinzione tra maiuscole e minuscole. L'interfaccia mostra il nome utente dell'interlocutore senza esporre l'indirizzo email.

## Architettura

Expo Router gestisce `/chat` e `/chat/[idConversazione]`. I componenti `ElencoConversazioniBoundary` e `ConversazioneBoundary` usano `GestioneChatControl` per la validazione applicativa e `chatDao` per l'accesso a Supabase. Il DAO carica la cronologia per blocchi e si iscrive agli inserimenti della sola conversazione aperta. Al ripristino della connessione ricarica i messaggi più recenti e unisce quelli ricevuti durante il caricamento.

## Persistenza e accesso

| Oggetto | Dati e regole |
| --- | --- |
| `conversazione` | Identificativo, due riferimenti distinti a `utente` e data dell'ultimo aggiornamento. La coppia è ordinata e univoca. |
| `messaggio` | Identificativo, conversazione, autore, testo fino a 1000 caratteri, data di invio e chiave di ripetizione. La chiave è univoca per dialogo e autore. |
| `apri_conversazione` | Verifica l'account chiamante, trova l'interlocutore per nome esatto e restituisce il dialogo della coppia. |
| `elenca_conversazioni` | Restituisce i dialoghi del chiamante con il nome dell'interlocutore. |
| `invia_messaggio` | Verifica la partecipazione, ricava l'autore dalla sessione e salva il testo. Un nuovo tentativo con la stessa chiave e lo stesso testo restituisce il messaggio già salvato. |

Le tabelle sono protette da RLS. Solo i partecipanti leggono righe o eventi della propria conversazione. Le modifiche passano attraverso le funzioni autorizzate. La cancellazione di un account rimuove le conversazioni a cui partecipa e i messaggi collegati tramite le chiavi esterne. La migrazione aggiunge `messaggio` alla pubblicazione `supabase_realtime`.
