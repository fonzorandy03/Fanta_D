import { Slot, useSegments } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';

export default function AuthLayout() {
  const segments = useSegments();

  if (segments.at(-1) !== 'login') return <Slot />;

  return <AccessoRoutes accesso="ospite"><Slot /></AccessoRoutes>;
}
