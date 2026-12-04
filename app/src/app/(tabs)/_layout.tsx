import AccessoRoutes from '@/components/accesso-routes';
import AppTabs from '@/components/app-tabs';

export default function TabsLayout() {
  return <AccessoRoutes accesso="standard"><AppTabs /></AccessoRoutes>;
}
