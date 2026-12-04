// Edge Function "leghe"
import { CreazioneLegaControl } from './CreazioneLegaControl.ts';

const creazioneLegaControl = new CreazioneLegaControl();

Deno.serve((richiesta) => creazioneLegaControl.gestisci(richiesta));
