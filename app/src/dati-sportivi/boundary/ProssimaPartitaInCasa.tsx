// Riga sotto il titolo dell'intestazione della Home (FD-MU-6): la prossima
// partita in casa della squadra del cuore. Senza partite future dice che non
// ce ne sono; senza squadra del cuore invita a sceglierla.
import { Text, View, StyleSheet } from 'react-native';

import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { CalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import {
  MESSAGGI_CALENDARIO,
  dataProssimaPartita,
  nessunaPartita,
} from '@/dati-sportivi/validazione/calendario';

export function ProssimaPartitaInCasa({ calendario }: { calendario: CalendarioCasalingo }) {
  const tema = useTheme();
  let testo: string | undefined;
  let secondaRiga: string | undefined;

  if (calendario.stato === 'senza_squadra') {
    testo = MESSAGGI_CALENDARIO.senzaSquadra;
  } else if (calendario.stato === 'errore') {
    testo = MESSAGGI_CALENDARIO.nonDisponibile;
  } else if (calendario.stato === 'pronto') {
    const prossima = calendario.prossime[0];
    if (prossima) {
      testo = `${calendario.squadra.nome} – ${prossima.avversaria}`;
      secondaRiga = `${dataProssimaPartita(new Date(prossima.dataOra))} · In casa`;
    } else {
      testo = nessunaPartita(calendario.squadra.nome);
    }
  }
  if (!testo) return null;

  return (
    <View style={stili.riquadro} testID="prossima-partita-in-casa">
      <Text style={[stili.testo, { color: tema.testoSuIntestazione }]}>{testo}</Text>
      {secondaRiga && <Text style={[stili.secondaria, { color: tema.sottotitoloIntestazione }]}>{secondaRiga}</Text>}
    </View>
  );
}

const stili = StyleSheet.create({
  riquadro: {
    marginTop: 12,
    padding: 12,
    gap: 2,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  testo: { ...Tipografia.corpoForte },
  secondaria: { ...Tipografia.piccolo },
});
