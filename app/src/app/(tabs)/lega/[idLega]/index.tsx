import { useLocalSearchParams } from 'expo-router';

import { useRicordaLega } from '@/hooks/use-lega-corrente';
import PaginaLegaBoundary from '@/leghe/boundary/PaginaLegaBoundary';

export default function PaginaLega() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();
  useRicordaLega(idLega);

  return <PaginaLegaBoundary />;
}
