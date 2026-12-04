# Inviti alla lega

Per il collaudo, applicare le migrazioni a un progetto Supabase di test e
configurare `RESEND_API_KEY` e `INVITI_EMAIL_MITTENTE` come segreti della
funzione `leghe`. Il mittente deve appartenere a un dominio verificato in Resend.
Supabase fornisce `SUPABASE_URL`, `SUPABASE_ANON_KEY` e
`SUPABASE_SERVICE_ROLE_KEY` nell'ambiente della funzione.

Accedere come Presidente e aprire **Le mie leghe → nome della lega → Invita utenti**. La
funzione verifica il JWT e i permessi, invia il link `fantad://invito/<id>`,
quindi registra l'invito e la notifica appena il provider accetta la richiesta.
La migrazione è accompagnata da `10_invio_email_invito.test.sql`.

I nuovi tentativi riutilizzano la stessa chiave di idempotenza entro 23 ore. Se una
prenotazione resta aperta oltre tale finestra, verificare l'esito su Resend prima
di rimuoverla o confermarla. Il link di adesione è gestito da USFD24.
