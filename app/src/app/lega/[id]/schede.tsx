import { useLocalSearchParams } from 'expo-router';

import ElencoSchedeBoundary from '@/schede/boundary/ElencoSchedeBoundary';

export default function Schede() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <ElencoSchedeBoundary key={id} idLega={id} />;
}
