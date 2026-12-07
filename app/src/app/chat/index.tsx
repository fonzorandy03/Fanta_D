import { router } from 'expo-router';

import ElencoConversazioniBoundary from '@/chat/boundary/ElencoConversazioniBoundary';
import AccessoRoutes from '@/components/accesso-routes';

export default function ChatRoute() {
  return (
    <AccessoRoutes accesso="standard">
      <ElencoConversazioniBoundary
        onIndietro={() => router.canGoBack() ? router.back() : router.replace('/profilo')}
        onApri={(id) => router.push({ pathname: '/chat/[idConversazione]', params: { idConversazione: id } })}
      />
    </AccessoRoutes>
  );
}
