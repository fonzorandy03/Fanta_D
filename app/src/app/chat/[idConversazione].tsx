import { Redirect, router, useLocalSearchParams } from 'expo-router';

import ConversazioneBoundary from '@/chat/boundary/ConversazioneBoundary';
import AccessoRoutes from '@/components/accesso-routes';
import { useSessione } from '@/hooks/use-sessione';

export default function ConversazioneRoute() {
  const { idConversazione } = useLocalSearchParams<{ idConversazione: string }>();
  const { utenteId } = useSessione();

  return (
    <AccessoRoutes accesso="standard">
      {idConversazione && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(idConversazione) && utenteId ? (
        <ConversazioneBoundary
          key={idConversazione + utenteId}
          id={idConversazione}
          utenteId={utenteId}
          onIndietro={() => router.canGoBack() ? router.back() : router.replace('/chat')}
        />
      ) : <Redirect href="/chat" />}
    </AccessoRoutes>
  );
}
