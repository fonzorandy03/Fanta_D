// Elenco "Le mie leghe" (FD-RF-25, mockup FD-MU-6), nella scheda "Leghe".
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { iniziali, ListaLeghe } from '@/leghe/boundary/ListaLeghe';
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';

export { iniziali };

export default function ElencoLegheBoundary() {
  return (
    <LegheBoundary titolo="Le mie leghe" carica={ConsultazioneLegaControl.consultaMieLeghe}>
      {(leghe) => <ListaLeghe leghe={leghe} />}
    </LegheBoundary>
  );
}
