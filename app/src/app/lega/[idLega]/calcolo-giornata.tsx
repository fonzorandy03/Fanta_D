import { useLocalSearchParams } from 'expo-router';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';

export default function CalcoloGiornata() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return <CalcoloGiornataBoundary key={idLega} idLega={idLega} />;
}
