// Edge Function "punteggi"
import { ConsultazioneDashboardControl } from './ConsultazioneDashboardControl.ts';

const consultazioneDashboardControl = new ConsultazioneDashboardControl();

Deno.serve((richiesta) => {
  const percorso = new URL(richiesta.url).pathname;
  if (percorso.endsWith('/punteggi/dashboard')) {
    return consultazioneDashboardControl.gestisci(richiesta);
  }
  return new Response(null, { status: 404 });
});
