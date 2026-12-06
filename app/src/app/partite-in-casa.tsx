// Calendario delle partite in casa della squadra del cuore (card US_FD_09).
import { router } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';
import CalendarioCasalingoBoundary from '@/dati-sportivi/boundary/CalendarioCasalingoBoundary';

export default function PartiteInCasaRoute() {
  return (
    <AccessoRoutes accesso="standard">
      <CalendarioCasalingoBoundary
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </AccessoRoutes>
  );
}
