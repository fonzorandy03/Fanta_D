import { useRouter, useSitemap, type Href } from 'expo-router';

import FormRegistrazioneBoundary from '@/account/boundary/FormRegistrazioneBoundary';
import { RegistrazioneControl } from '@/account/control/RegistrazioneControl';

const sceltaSquadra = '/squadra-cuore';

export default function RegistrazioneRoute() {
  const router = useRouter();
  const sitemap = useSitemap();
  // USFD31 fornisce la schermata. Prima che sia integrata, evita di avviare un flusso monco.
  const passoSuccessivoDisponibile = sitemap?.children.some((route) => route.href === sceltaSquadra);

  return (
    <FormRegistrazioneBoundary
      registra={passoSuccessivoDisponibile ? RegistrazioneControl.registra : undefined}
      vaiAllaSceltaSquadra={
        passoSuccessivoDisponibile
          ? () => router.replace(`${sceltaSquadra}?origine=registrazione` as Href)
          : undefined
      }
    />
  );
}
