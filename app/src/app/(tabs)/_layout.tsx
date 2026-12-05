import AccessoRoutes from '@/components/accesso-routes';
import AppTabs from '@/components/app-tabs';
import { LegaCorrenteProvider } from '@/hooks/use-lega-corrente';
import { useSessione } from '@/hooks/use-sessione';

export default function TabsLayout() {
  const { utenteId } = useSessione();

  return (
    <AccessoRoutes accesso="standard">
      <LegaCorrenteProvider key={utenteId}>
        <AppTabs />
      </LegaCorrenteProvider>
    </AccessoRoutes>
  );
}
