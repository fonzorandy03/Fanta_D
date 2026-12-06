import { useLocalSearchParams } from 'expo-router';

import SchedaDiGiornataBoundary from '@/schede/boundary/SchedaDiGiornataBoundary';

export default function Scheda() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <SchedaDiGiornataBoundary key={id} idScheda={id} />;
}
