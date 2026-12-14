const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Configurazione = { url?: string; chiavePubblica?: string; chiaveServer?: string };

function errore(codice: string, status: number) {
  return Response.json({ codice }, { status, headers: cors });
}

export async function gestisciEliminazioneUtente(
  richiesta: Request,
  { url, chiavePubblica, chiaveServer }: Configurazione,
  invia = fetch,
): Promise<Response> {
  if (richiesta.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (richiesta.method !== 'POST') return errore('metodo_non_ammesso', 405);

  const autorizzazione = richiesta.headers.get('Authorization');
  if (!autorizzazione?.startsWith('Bearer ')) return errore('sessione_richiesta', 401);

  const corpo = await richiesta.json().catch(() => undefined) as { idUtente?: unknown } | undefined;
  if (typeof corpo?.idUtente !== 'string' || !uuid.test(corpo.idUtente)) {
    return errore('utente_non_valido', 400);
  }
  const idUtente = corpo.idUtente.toLowerCase();
  if (!url || !chiavePubblica || !chiaveServer) return errore('eliminazione_fallita', 503);

  const intestazioniUtente = { apikey: chiavePubblica, Authorization: autorizzazione };
  const intestazioniServer = { apikey: chiaveServer, Authorization: 'Bearer ' + chiaveServer };

  async function utentePresidente() {
    const parametri = new URLSearchParams({
      select: 'id', utente_id: 'eq.' + idUtente, ruolo: 'eq.presidente', limit: '1',
    });
    const risposta = await invia(url + '/rest/v1/partecipazione?' + parametri, {
      headers: intestazioniServer,
      signal: AbortSignal.timeout(8000),
    });
    if (!risposta.ok) throw new Error('Verifica del ruolo non riuscita');
    const righe: unknown = await risposta.json();
    if (!Array.isArray(righe)) throw new Error('Risposta non valida');
    return righe.length > 0;
  }

  try {
    const sessione = await invia(url + '/auth/v1/user', {
      headers: intestazioniUtente,
      signal: AbortSignal.timeout(8000),
    });
    if (sessione.status === 401 || sessione.status === 403) return errore('sessione_richiesta', 401);
    if (!sessione.ok) return errore('eliminazione_fallita', 503);
    const utente = await sessione.json() as { id?: string };
    if (!utente.id || !uuid.test(utente.id)) return errore('sessione_richiesta', 401);

    const ruolo = await invia(url + '/rest/v1/rpc/e_amministratore', {
      method: 'POST',
      headers: { ...intestazioniUtente, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    });
    if (!ruolo.ok) return errore('eliminazione_fallita', 503);
    if (await ruolo.json() !== true) return errore('amministratore_richiesto', 403);
    if (utente.id.toLowerCase() === idUtente) return errore('account_proprio', 409);
    if (await utentePresidente()) return errore('utente_presidente', 409);

    const eliminazione = await invia(url + '/auth/v1/admin/users/' + idUtente, {
      method: 'DELETE',
      headers: { ...intestazioniServer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ should_soft_delete: false }),
      signal: AbortSignal.timeout(8000),
    });
    if (eliminazione.ok) return Response.json({ ok: true }, { headers: cors });

    const esito = await eliminazione.json().catch(() => undefined) as { error_code?: string } | undefined;
    if (eliminazione.status === 404 && esito?.error_code === 'user_not_found') {
      return Response.json({ ok: true }, { headers: cors });
    }
    // Il trigger può impedire il cascade se il ruolo è cambiato dopo la prima verifica.
    if (await utentePresidente()) return errore('utente_presidente', 409);
    return errore('eliminazione_fallita', 503);
  } catch {
    return errore('eliminazione_fallita', 503);
  }
}
