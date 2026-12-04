// Controller della dashboard nella Home (FD-RF-33): legge la richiesta HTTP
// e traduce l'esito del Service nella risposta.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

import { ConsultazioneDashboardService } from './ConsultazioneDashboardService.ts';
import { DashboardDAO } from './DashboardDAO.ts';

const MESSAGGIO_ERRORE_TECNICO = 'Operazione non riuscita. Riprova più tardi.';

type CreaDAO = (token: string) => DashboardDAO;

function rispondi(stato: number, corpo: unknown): Response {
  return Response.json(corpo, { status: stato, headers: corsHeaders });
}

export class ConsultazioneDashboardControl {
  private readonly creaDAO: CreaDAO;

  constructor(creaDAO: CreaDAO = (token) => new DashboardDAO(token)) {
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
      const dao = this.creaDAO(token);
      const utenteId = await dao.idUtenteAutenticato();
      if (!utenteId) return rispondi(401, { messaggio: MESSAGGIO_ERRORE_TECNICO });

      const dashboard = await new ConsultazioneDashboardService(dao).datiDashboard(utenteId);
      return rispondi(200, dashboard);
    } catch (errore) {
      console.error('Consultazione della dashboard non riuscita', errore);
      return rispondi(500, { messaggio: MESSAGGIO_ERRORE_TECNICO });
    }
  }
}
