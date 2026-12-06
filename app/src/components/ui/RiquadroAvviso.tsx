// Riquadro dei mockup con icona e testo: arancione per gli avvisi, rosso per
// gli errori (questo è un avviso per i lettori di schermo).
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Raggi } from '@/constants/theme';

import { Icona } from './Icona';

const C = Colors.light;

type Proprieta = { testo: string; tono: 'avviso' | 'errore' };

export function RiquadroAvviso({ testo, tono }: Proprieta) {
  const errore = tono === 'errore';
  const colore = errore ? C.danger : C.avvisoTesto;

  return (
    <View
      accessibilityRole={errore ? 'alert' : undefined}
      style={[stili.riquadro, { backgroundColor: errore ? C.pericoloChiaro : C.accentoChiaro }]}>
      <Icona nome="avviso" colore={colore} dimensione={20} />
      <Text style={[stili.testo, { color: colore, fontWeight: errore ? '600' : '500' }]}>{testo}</Text>
    </View>
  );
}

const stili = StyleSheet.create({
  riquadro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: Raggi.riquadro,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  testo: { flex: 1, fontSize: 14, lineHeight: 20 },
});
