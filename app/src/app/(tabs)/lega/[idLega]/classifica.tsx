import { useLocalSearchParams } from 'expo-router';

import { useRicordaLega } from '@/hooks/use-lega-corrente';
import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';

export default function Classifica() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  useRicordaLega(idLega);

  return <ClassificaDiLegaBoundary key={idLega} idLega={idLega} />;
}
