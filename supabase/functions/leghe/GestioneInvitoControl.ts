// GestioneInvitoControl (RAD), lato del Fanta-Allenatore invitato: legge la
// richiesta HTTP e traduce l'esito del Service nella risposta.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

import { GestioneInvitoService, MESSAGGIO_INVITO_NON_VALIDO } from './GestioneInvitoService.ts';
import { InvitoDAO } from './InvitoDAO.ts';

export const MESSAGGIO_ERRORE_TECNICO = 'Operazione non riuscita. Riprova più tardi.';

type CreaDAO = (
  token: string,
) => Pick<InvitoDAO, 'utenteAutenticato' | 'leggiInvito' | 'rispondiInvito'>;

function rispondi(stato: number, corpo: unknown): Response {
  return Response.json(corpo, { status: stato, headers: corsHeaders });
}

export class GestioneInvitoControl {
  private readonly creaDAO: CreaDAO;

  constructor(creaDAO: CreaDAO = (token) => new InvitoDAO(token)) {
    this.creaDAO = creaDAO;
  }

  async gestisci(richiesta: Request): Promise<Response> {
    if (richiesta.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (richiesta.method !== 'POST') {
      return rispondi(405, { messaggio: MESSAGGIO_ERRORE_TECNICO });
    }

    try {
      const token = richiesta.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
      if (!token) return rispondi(401, { messaggio: MESSAGGIO_ERRORE_TECNICO });

      const invitoDAO = this.creaDAO(token);
      if (!(await invitoDAO.utenteAutenticato())) {
        return rispondi(401, { messaggio: MESSAGGIO_ERRORE_TECNICO });
      }

      const corpo = await richiesta.json().catch(() => null);
      const azione: unknown = corpo?.azione;
      if (azione !== 'leggi' && azione !== 'accetta' && azione !== 'rifiuta') {
        return rispondi(400, { messaggio: MESSAGGIO_ERRORE_TECNICO });
      }

      const service = new GestioneInvitoService(invitoDAO);
      const esito =
        azione === 'leggi'
          ? await service.leggi(corpo.idInvito)
          : await service.rispondi(corpo.idInvito, azione === 'accetta');

      if (!esito.ok) return rispondi(404, { messaggio: MESSAGGIO_INVITO_NON_VALIDO });
      return rispondi(200, 'invito' in esito ? { invito: esito.invito } : { stato: esito.stato });
    } catch (errore) {
      console.error('Risposta all\'invito non riuscita', errore);
      return rispondi(500, { messaggio: MESSAGGIO_ERRORE_TECNICO });
    }
  }
}
