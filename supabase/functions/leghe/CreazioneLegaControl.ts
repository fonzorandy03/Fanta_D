// Controller della creazione di una lega: legge la richiesta HTTP
// e traduce l'esito del Service nella risposta.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

import { CreazioneLegaService } from './CreazioneLegaService.ts';
import { LegaDAO } from './LegaDAO.ts';

const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';

function rispondi(stato: number, corpo: unknown): Response {
  return Response.json(corpo, { status: stato, headers: corsHeaders });
}

export class CreazioneLegaControl {
  async gestisci(richiesta: Request): Promise<Response> {
    if (richiesta.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (richiesta.method !== 'POST') {
      return rispondi(405, { messaggio: MESSAGGIO_SALVATAGGIO });
    }

    try {
      const token = richiesta.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
      if (!token) return rispondi(401, { messaggio: MESSAGGIO_SALVATAGGIO });

      const legaDAO = new LegaDAO(token);
      if (!(await legaDAO.utenteAutenticato())) {
        return rispondi(401, { messaggio: MESSAGGIO_SALVATAGGIO });
      }

      // un corpo assente o non leggibile equivale a campi mancanti
      const corpo = await richiesta.json().catch(() => null);
      const esito = await new CreazioneLegaService(legaDAO).creaLega(
        corpo?.nomeLega,
        corpo?.girone_id,
      );

      return esito.ok
        ? rispondi(201, { id: esito.id })
        : rispondi(400, { errori: esito.errori });
    } catch (errore) {
      console.error('Creazione della lega non riuscita', errore);
      return rispondi(500, { messaggio: MESSAGGIO_SALVATAGGIO });
    }
  }
}
