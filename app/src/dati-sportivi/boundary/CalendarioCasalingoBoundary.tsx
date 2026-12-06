// Schermata "Partite in casa" (FD-MU-20, FD-RF-09): calendario mensile con le
// partite in casa della squadra del cuore attuale. Gli stati (caricamento,
// senza squadra, errore, nessuna partita) sono sempre visibili e spiegati.
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { MessaggioErrore, PulsantePrincipale, PulsanteSecondario, Schermata } from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { CalendarioMese } from './CalendarioMese';
import { useCalendarioCasalingo } from './useCalendarioCasalingo';
import { MESSAGGI_CALENDARIO } from '@/dati-sportivi/validazione/calendario';

type Proprieta = { onIndietro?: () => void };

export default function CalendarioCasalingoBoundary({ onIndietro }: Proprieta) {
  const tema = useTheme();
  const calendario = useCalendarioCasalingo();

  function contenuto() {
    switch (calendario.stato) {
      case 'caricamento':
        return <ActivityIndicator accessibilityLabel="Caricamento calendario" />;
      case 'senza_squadra':
        return (
          <>
            <Text style={[stili.testo, { color: tema.testoDebole }]}>{MESSAGGI_CALENDARIO.senzaSquadra}</Text>
            <PulsantePrincipale etichetta="Scegli la squadra" href="/squadra-cuore" />
          </>
        );
      case 'errore':
        return (
          <>
            <MessaggioErrore testo={MESSAGGI_CALENDARIO.nonDisponibile} />
            <PulsanteSecondario etichetta="Riprova" onPress={calendario.riprova} />
          </>
        );
      case 'pronto':
        return (
          <CalendarioMese
            squadra={calendario.squadra.nome}
            mese={calendario.mese}
            partite={calendario.partiteMese}
            inCaricamento={calendario.meseInCaricamento}
            onCambiaMese={calendario.vaiAlMese}
          />
        );
    }
  }

  return (
    <Schermata
      titolo="Partite in casa"
      sottotitolo={calendario.stato === 'pronto' ? calendario.squadra.nome : undefined}
      onIndietro={onIndietro}>
      {contenuto()}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  testo: { ...Tipografia.corpo },
});
