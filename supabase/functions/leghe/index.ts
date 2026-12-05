const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const formatoEmail = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function errore(codice: string, status: number) {
  return Response.json({ codice }, { status, headers: cors });
}

const erroriDatabase = new Map([
  ['P2021', ['presidente_richiesto', 403] as const],
  ['P2022', ['destinatario_assente', 404] as const],
  ['P2023', ['invito_duplicato', 409] as const],
  ['23505', ['invito_duplicato', 409] as const],
]);

async function erroreDatabase(risposta: Response) {
  const esito = await risposta.json().catch(() => undefined) as { code?: string } | undefined;
  const mappa = esito?.code && erroriDatabase.get(esito.code);
  return mappa ? errore(mappa[0], mappa[1]) : errore('invio_fallito', 503);
}

Deno.serve(async (richiesta) => {
  if (richiesta.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (richiesta.method !== 'POST') return errore('metodo_non_ammesso', 405);
  const autorizzazione = richiesta.headers.get('Authorization');
  if (!autorizzazione?.startsWith('Bearer ')) return errore('sessione_richiesta', 401);

  const corpo = await richiesta.json().catch(() => undefined) as { idLega?: unknown; email?: unknown } | undefined;
  if (typeof corpo?.idLega !== 'string' || !uuid.test(corpo.idLega)) return errore('lega_non_valida', 400);
  const email = typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : '';
  if (email.length > 100 || !formatoEmail.test(email)) return errore('email_non_valida', 400);

  const url = Deno.env.get('SUPABASE_URL');
  const chiavePubblica = Deno.env.get('SUPABASE_ANON_KEY');
  const chiaveServer = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const chiaveResend = Deno.env.get('RESEND_API_KEY');
  const mittenteEmail = Deno.env.get('INVITI_EMAIL_MITTENTE');
  if (!url || !chiavePubblica || !chiaveServer || !chiaveResend || !mittenteEmail) {
    return errore('invio_fallito', 503);
  }

  try {
    const rispostaUtente = await fetch(url + '/auth/v1/user', {
      headers: { apikey: chiavePubblica, Authorization: autorizzazione },
      signal: AbortSignal.timeout(8000),
    });
    if (!rispostaUtente.ok) {
      return rispostaUtente.status === 401 || rispostaUtente.status === 403
        ? errore('sessione_richiesta', 401) : errore('invio_fallito', 503);
    }
    const utente = await rispostaUtente.json() as { id?: string };
    if (!utente.id || !uuid.test(utente.id)) return errore('sessione_richiesta', 401);

    const rpc = (nome: 'prepara_invio_invito' | 'conferma_invio_invito', parametri: object) =>
      fetch(url + '/rest/v1/rpc/' + nome, {
        method: 'POST',
        headers: {
          apikey: chiaveServer,
          Authorization: 'Bearer ' + chiaveServer,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(parametri),
        signal: AbortSignal.timeout(8000),
      });

    const preparazione = await rpc('prepara_invio_invito', {
      p_mittente: utente.id, p_lega: corpo.idLega, p_email: email,
    });
    if (!preparazione.ok) return await erroreDatabase(preparazione);
    const invito = await preparazione.json() as { id?: string; email?: string };
    if (!invito.id || !uuid.test(invito.id) || !invito.email) return errore('invio_fallito', 503);

    const collegamento = 'fantad://invito/' + invito.id;
    const spedizione = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + chiaveResend,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'fantad-invito/' + invito.id,
      },
      body: JSON.stringify({
        from: mittenteEmail,
        to: [invito.email],
        subject: 'Invito a una lega FantaD',
        text: 'Hai ricevuto un invito a una lega FantaD. Apri l’invito nell’app: ' + collegamento,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!spedizione.ok) return errore('invio_fallito', 503);

    const conferma = await rpc('conferma_invio_invito', { p_mittente: utente.id, p_invito: invito.id });
    if (!conferma.ok) return await erroreDatabase(conferma);
    return Response.json({ idInvito: invito.id }, { headers: cors });
  } catch {
    return errore('invio_fallito', 503);
  }
});
