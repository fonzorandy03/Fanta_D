import { useRouter } from 'expo-router';

import FormRegistrazioneBoundary from '@/account/boundary/FormRegistrazioneBoundary';
import { RegistrazioneControl } from '@/account/control/RegistrazioneControl';

export default function RegistrazioneRoute() {
  const router = useRouter();

  return (
    <FormRegistrazioneBoundary
      registra={RegistrazioneControl.registra}
      vaiAllaSceltaSquadra={() => router.replace({ pathname: '/squadra-cuore', params: { origine: 'registrazione' } })}
    />
  );
}
