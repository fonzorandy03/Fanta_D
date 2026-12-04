// Edge Function "leghe"
import { CreazioneLegaControl } from './CreazioneLegaControl.ts';
import { GestioneInvitoControl } from './GestioneInvitoControl.ts';

const creazioneLegaControl = new CreazioneLegaControl();
const gestioneInvitoControl = new GestioneInvitoControl();

Deno.serve((richiesta) =>
  new URL(richiesta.url).pathname.endsWith('/leghe/invito')
    ? gestioneInvitoControl.gestisci(richiesta)
    : creazioneLegaControl.gestisci(richiesta),
);
