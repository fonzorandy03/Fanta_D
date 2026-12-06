// Pillole di stato dei mockup: Da compilare, Salvata, Non inserito, Chiusa,
// contatori "n / 5".
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Raggi } from '@/constants/theme';

const C = Colors.light;

export type TonoPillola = 'arancione' | 'blu' | 'rosso' | 'grigio';

const COLORI: Record<TonoPillola, { sfondo: string; testo: string }> = {
  arancione: { sfondo: C.accentoChiaro, testo: C.accentoTesto },
  blu: { sfondo: C.primarioChiaro, testo: C.link },
  rosso: { sfondo: C.pericoloChiaro, testo: C.danger },
  grigio: { sfondo: C.grigioRiquadro, testo: C.testoDebole },
};

type Proprieta = { testo: string; tono: TonoPillola; accessibilityLabel?: string };

export function Pillola({ testo, tono, accessibilityLabel }: Proprieta) {
  const { sfondo, testo: colore } = COLORI[tono];

  return (
    <View style={[stili.pillola, { backgroundColor: sfondo }]}>
      <Text accessibilityLabel={accessibilityLabel} style={[stili.testo, { color: colore }]}>
        {testo}
      </Text>
    </View>
  );
}

const stili = StyleSheet.create({
  pillola: {
    alignSelf: 'flex-start',
    borderRadius: Raggi.pillola,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  testo: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
});
