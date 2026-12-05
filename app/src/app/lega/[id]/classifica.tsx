import { useLocalSearchParams } from 'expo-router';

import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';

export default function Classifica() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <ClassificaDiLegaBoundary key={id} idLega={id} />;
}
