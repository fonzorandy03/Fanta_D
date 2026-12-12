import { Redirect } from 'expo-router';

import AccessoRoutes from '@/components/accesso-routes';
import AppTabs from '@/components/app-tabs';
import { LegaCorrenteProvider } from '@/hooks/use-lega-corrente';
import { useSessione } from '@/hooks/use-sessione';

export default function TabsLayout() {
  const { utenteId, squadraCuoreDaScegliere } = useSessione();

  return (
    <AccessoRoutes accesso="standard">
      {squadraCuoreDaScegliere ? (
        <Redirect href={{ pathname: '/squadra-cuore', params: { origine: 'registrazione' } }} />
      ) : (
        <LegaCorrenteProvider key={utenteId}>
          <AppTabs />
        </LegaCorrenteProvider>
      )}
    </AccessoRoutes>
  );
}
