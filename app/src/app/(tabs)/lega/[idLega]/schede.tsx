import { useLocalSearchParams } from 'expo-router';

import { useRicordaLega } from '@/hooks/use-lega-corrente';
import ElencoSchedeBoundary from '@/schede/boundary/ElencoSchedeBoundary';

export default function Schede() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  useRicordaLega(idLega);

  return <ElencoSchedeBoundary key={idLega} idLega={idLega} />;
}
