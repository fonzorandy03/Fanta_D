// Scelta della squadra del cuore (UC-FD-04, card US_FD_31). La registrazione
// apre /squadra-cuore?origine=registrazione dopo il primo passo.
import { router, useLocalSearchParams } from 'expo-router';

import SceltaSquadraBoundary from '@/account/boundary/SceltaSquadraBoundary';
import AccessoRoutes from '@/components/accesso-routes';
import { useSessione } from '@/hooks/use-sessione';

function tornaAllaHome() {
  router.replace('/');
}

export default function SquadraCuoreRoute() {
  const { origine } = useLocalSearchParams<{ origine?: string }>();
  const { squadraCuoreDaScegliere, riprova } = useSessione();
  const daRegistrazione = origine === 'registrazione' || squadraCuoreDaScegliere;

  const tornaAlProfilo = () => (router.canGoBack() ? router.back() : tornaAllaHome());

  function completaRegistrazione() {
    riprova();
    tornaAllaHome();
  }

  return (
    <AccessoRoutes accesso="standard">
      <SceltaSquadraBoundary
        origine={daRegistrazione ? 'registrazione' : 'profilo'}
        onIndietro={daRegistrazione ? undefined : tornaAlProfilo}
        onSalvata={daRegistrazione ? completaRegistrazione : tornaAlProfilo}
      />
    </AccessoRoutes>
  );
}
