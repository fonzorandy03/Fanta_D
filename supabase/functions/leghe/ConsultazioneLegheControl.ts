// Controller della consultazione delle leghe (FD-RF-25): legge la richiesta
// HTTP e traduce l'esito del Service nella risposta.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

import { ConsultazioneLegheService } from './ConsultazioneLegheService.ts';
import { LegaDAO } from './LegaDAO.ts';

const MESSAGGIO_ERRORE_TECNICO = 'Operazione non riuscita. Riprova più tardi.';

type CreaDAO = (token: string) => Pick<LegaDAO, 'idUtenteAutenticato' | 'partecipazioniUtente'>;

function rispondi(stato: number, corpo: unknown): Response {
  return Response.json(corpo, { status: stato, headers: corsHeaders });
}

export class ConsultazioneLegheControl {
  private readonly creaDAO: CreaDAO;

  constructor(creaDAO: CreaDAO = (token) => new LegaDAO(token)) {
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

      // l'utente si ricava dal token, mai dal corpo della richiesta
      const legaDAO = this.creaDAO(token);
      const utenteId = await legaDAO.idUtenteAutenticato();
      if (!utenteId) return rispondi(401, { messaggio: MESSAGGIO_ERRORE_TECNICO });

      const leghe = await new ConsultazioneLegheService(legaDAO).leghePartecipate(utenteId);
      return rispondi(200, { leghe });
    } catch (errore) {
      console.error('Consultazione delle leghe non riuscita', errore);
      return rispondi(500, { messaggio: MESSAGGIO_ERRORE_TECNICO });
    }
  }
}
