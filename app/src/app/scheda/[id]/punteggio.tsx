import { useLocalSearchParams } from 'expo-router';

import DettaglioPunteggioBoundary from '@/punteggi/boundary/DettaglioPunteggioBoundary';

export default function DettaglioPunteggio() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <DettaglioPunteggioBoundary key={id} idScheda={id} />;
}
