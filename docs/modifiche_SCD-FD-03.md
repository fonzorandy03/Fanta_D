# Modifiche a SCD-FD-03 (Invito ad una lega)

Story US_FD_24. Nella repository c'è solo l'esportazione in PDF del diagramma
(`RAD/Diagrams/Statechart Diagrams/SCD-FD-03_Invito.drawio-2.drawio.pdf`), senza il
sorgente `.drawio`: il diagramma va aggiornato dal sorgente ed esportato di nuovo.
Va aggiornata anche l'immagine del paragrafo 3.4.4.1.3 del RAD.

## Nuovo stato

`in_attesa_approvazione`: il Fanta-Allenatore ha accettato l'invito e la richiesta di adesione
attende il Presidente di Lega (UC-FD-05 passi 8, 9 e 9.a1; TCS TC_2.2_9).

## Transizioni

| Da | A | Evento | Riferimento |
|---|---|---|---|
| Inviato | in_attesa_approvazione | Il Fanta-Allenatore seleziona "Accetta invito" | UC-FD-05 passo 7 |
| in_attesa_approvazione | Accettato | Il Presidente approva la richiesta | UC-FD-05 passo 9 |
| in_attesa_approvazione | Rifiutato | Il Presidente rifiuta la richiesta | UC-FD-05 9.a2 |
| Inviato | Rifiutato | Il Fanta-Allenatore rifiuta l'invito | UC-FD-05 7.a |
| Inviato | Scaduto | Link aperto dopo più di 7 giorni | UC-FD-05 6.a1 |

## Da togliere

La transizione diretta Inviato → Accettato ("Fanta-Allenatore accetta l'invito").

## Invariato

Lo stato iniziale (il Presidente invia l'invito), la transizione Inviato → Annullato e
le chiusure degli stati finali. "Utente aggiunto ai partecipanti della lega" resta
sull'uscita da Accettato.
