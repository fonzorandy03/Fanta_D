import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ListaLeghe } from '@/leghe/boundary/ListaLeghe';

export default function ElencoLegheBoundary() {
  return (
    <LegheBoundary titolo="Le mie leghe">
      {(leghe) => <ListaLeghe leghe={leghe} />}
    </LegheBoundary>
  );
}
