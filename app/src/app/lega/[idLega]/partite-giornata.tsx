import { useLocalSearchParams } from 'expo-router';

import SelezionePartiteBoundary from '@/schede/boundary/SelezionePartiteBoundary';

export default function PartiteGiornata() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return <SelezionePartiteBoundary key={idLega} idLega={idLega} />;
}
