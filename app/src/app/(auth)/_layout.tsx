import { Slot } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';

export default function AuthLayout() {
  return <AccessoRoutes accesso="ospite"><Slot /></AccessoRoutes>;
}
