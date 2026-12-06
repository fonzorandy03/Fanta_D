// Sezione "Partite in casa" della Home (FD-MU-6): le prossime partite in casa
// della squadra del cuore, con il rimando al calendario completo (FD-MU-20).
// Resta sempre visibile: senza partite, senza squadra o con un errore dice
// perché non c'è nulla da mostrare.
import { StyleSheet, Text, View } from 'react-native';

import { MessaggioErrore, PulsanteSecondario, Scheda, TitoloSezione } from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { CalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import {
  MESSAGGI_CALENDARIO,
  dataEstesa,
  nessunaPartita,
} from '@/dati-sportivi/validazione/calendario';

const MOSTRATE_IN_HOME = 3;

type Proprieta = { calendario: CalendarioCasalingo; onRiprova: () => void };

export function SezioneCalendarioHome({ calendario, onRiprova }: Proprieta) {
  const tema = useTheme();

  function contenuto() {
    if (calendario.stato === 'caricamento') {
      return <Text style={[stili.testo, { color: tema.testoDebole }]}>Caricamento…</Text>;
    }
    if (calendario.stato === 'senza_squadra') {
      return <Text style={[stili.testo, { color: tema.testoDebole }]}>{MESSAGGI_CALENDARIO.senzaSquadra}</Text>;
    }
    if (calendario.stato === 'errore') {
      return (
        <View style={stili.colonna}>
          <MessaggioErrore testo={MESSAGGI_CALENDARIO.nonDisponibile} />
          <PulsanteSecondario etichetta="Riprova" onPress={onRiprova} compatto />
        </View>
      );
    }
    if (calendario.prossime.length === 0) {
      return <Text style={[stili.testo, { color: tema.testoDebole }]}>{nessunaPartita(calendario.squadra.nome)}</Text>;
    }
    return (
      <View style={stili.colonna}>
        {calendario.prossime.slice(0, MOSTRATE_IN_HOME).map((partita) => (
          <View key={partita.id} style={stili.partita}>
            <Text style={[stili.avversaria, { color: tema.testoForte }]}>
              {calendario.squadra.nome} – {partita.avversaria}
            </Text>
            <Text style={[stili.testo, { color: tema.testoDebole }]}>
              {dataEstesa(new Date(partita.dataOra))} · Giornata {partita.numeroGiornata}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <>
      <TitoloSezione testo="Partite in casa" />
      <Scheda style={stili.scheda} testID="sezione-partite-in-casa">
        {contenuto()}
        <PulsanteSecondario etichetta="Apri il calendario" href="/partite-in-casa" tono="blu" compatto />
      </Scheda>
    </>
  );
}

const stili = StyleSheet.create({
  scheda: { padding: 14, gap: 12 },
  colonna: { gap: 10 },
  partita: { gap: 2 },
  avversaria: { ...Tipografia.corpoForte },
  testo: { ...Tipografia.piccolo },
});
