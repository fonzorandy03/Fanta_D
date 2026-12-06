import { Slot } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';

export default function AdminLayout() {
  return <AccessoRoutes accesso="amministratore"><Slot /></AccessoRoutes>;
}
