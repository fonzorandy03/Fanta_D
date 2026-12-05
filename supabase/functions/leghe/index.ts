// Edge Function "leghe"
import { ConsultazioneLegheControl } from './ConsultazioneLegheControl.ts';
import { CreazioneLegaControl } from './CreazioneLegaControl.ts';
import { GestioneInvitoControl } from './GestioneInvitoControl.ts';

const creazioneLegaControl = new CreazioneLegaControl();
const gestioneInvitoControl = new GestioneInvitoControl();
const consultazioneLegheControl = new ConsultazioneLegheControl();

Deno.serve((richiesta) => {
  const percorso = new URL(richiesta.url).pathname;
  if (percorso.endsWith('/leghe/invito')) return gestioneInvitoControl.gestisci(richiesta);
  if (percorso.endsWith('/leghe/mie')) return consultazioneLegheControl.gestisci(richiesta);
  return creazioneLegaControl.gestisci(richiesta);
});
