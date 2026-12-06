// Etichetta di sezione in maiuscolo grigio (solo a video: il testo resta quello dato) ("PARTECIPANTI (1)"), con un
// elemento facoltativo a destra (per esempio una pillola).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Proprieta = { testo: string; destra?: ReactNode };

export function EtichettaSezione({ testo, destra }: Proprieta) {
  const tema = useTheme();

  return (
    <View style={stili.riga}>
      <Text accessibilityRole="header" style={[stili.testo, { color: tema.testoDebole }]}>
        {testo}
      </Text>
      {destra}
    </View>
  );
}

const stili = StyleSheet.create({
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  testo: { ...Tipografia.etichettaSezione, textTransform: 'uppercase' },
});
