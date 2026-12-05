import { useLocalSearchParams } from 'expo-router';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';

export default function CalcoloGiornata() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <CalcoloGiornataBoundary key={id} idLega={id} />;
}
