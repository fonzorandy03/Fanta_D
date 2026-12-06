// "Scheda" dei mockup: riquadro bianco con bordo sottile e angoli arrotondati.
// Con tono "accento" diventa il riquadro arancione tratteggiato di "Gestione lega".
import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Raggi } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Proprieta = PropsWithChildren<{
  tono?: 'normale' | 'selezionata' | 'accento';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>;

export function Scheda({ tono = 'normale', style, testID, children }: Proprieta) {
  const tema = useTheme();
  const colori = {
    normale: { backgroundColor: tema.superficie, borderColor: tema.bordo },
    selezionata: { backgroundColor: tema.primarioChiaro, borderColor: tema.bordo },
    accento: { backgroundColor: tema.accentoChiaro, borderColor: tema.accento },
  }[tono];

  return (
    <View
      testID={testID}
      style={[stili.scheda, colori, tono === 'accento' && stili.tratteggiata, style]}>
      {children}
    </View>
  );
}

const stili = StyleSheet.create({
  scheda: { borderRadius: Raggi.grande, borderWidth: 1, overflow: 'hidden' },
  tratteggiata: { borderWidth: 2, borderStyle: 'dashed' },
});
