import { useLocalSearchParams } from 'expo-router';

import ElencoSchedeBoundary from '@/schede/boundary/ElencoSchedeBoundary';

export default function Schede() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return <ElencoSchedeBoundary key={idLega} idLega={idLega} />;
}
