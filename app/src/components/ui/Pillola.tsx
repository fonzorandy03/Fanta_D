// Pillole di stato dei mockup: Da compilare (arancione), Salvata (blu),
// Presidente (arancione), In attesa, Accettato, Rifiutato, Scaduto, Annullato.
import { StyleSheet, Text, View } from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TonoPillola = 'arancione' | 'blu' | 'verde' | 'rosso' | 'grigio';

type Proprieta = { testo: string; tono: TonoPillola; accessibilityLabel?: string };

export function Pillola({ testo, tono, accessibilityLabel }: Proprieta) {
  const tema = useTheme();
  const colori = {
    arancione: { sfondo: tema.accentoChiaro, testo: tema.accentoTesto },
    blu: { sfondo: tema.primarioChiaro, testo: tema.link },
    verde: { sfondo: tema.successoChiaro, testo: tema.successo },
    rosso: { sfondo: tema.pericoloChiaro, testo: tema.danger },
    grigio: { sfondo: tema.neutroChiaro, testo: tema.testoDebole },
  }[tono];

  return (
    <View style={[stili.pillola, { backgroundColor: colori.sfondo }]}>
      <Text accessibilityLabel={accessibilityLabel} style={[stili.testo, { color: colori.testo }]}>{testo}</Text>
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
  testo: Tipografia.pillola,
});
