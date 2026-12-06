import { router } from 'expo-router';

import FormSegnalazioneBoundary from '@/admin/boundary/FormSegnalazioneBoundary';
import AccessoRoutes from '@/components/accesso-routes';

export default function SegnalazioneRoute() {
  return (
    <AccessoRoutes accesso="standard">
      <FormSegnalazioneBoundary onIndietro={() => router.replace('/profilo')} />
    </AccessoRoutes>
  );
}
