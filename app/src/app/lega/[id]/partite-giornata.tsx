import { useLocalSearchParams } from 'expo-router';

import SelezionePartiteBoundary from '@/schede/boundary/SelezionePartiteBoundary';

export default function PartiteGiornata() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <SelezionePartiteBoundary key={id} idLega={id} />;
}
