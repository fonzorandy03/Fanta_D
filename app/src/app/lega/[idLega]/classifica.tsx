import { useLocalSearchParams } from 'expo-router';

import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';

export default function Classifica() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return <ClassificaDiLegaBoundary key={idLega} idLega={idLega} />;
}
