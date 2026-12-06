import { router } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';
import { useSessione } from '@/hooks/use-sessione';
import NotificaBoundary from '@/notifiche/boundary/NotificaBoundary';

export default function NotificheRoute() {
  const { stato, utenteId } = useSessione();
  const accesso = stato === 'amministratore' ? 'amministratore' : 'standard';

  return (
    <AccessoRoutes accesso={accesso}>
      <NotificaBoundary key={utenteId} onIndietro={() => {
        if (router.canGoBack()) router.back();
        else router.replace(accesso === 'amministratore' ? '/utenti' : '/');
      }} />
    </AccessoRoutes>
  );
}
