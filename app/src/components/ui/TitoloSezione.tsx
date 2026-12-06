// Titolo di sezione dei mockup ("Accesso rapido", "Le mie leghe"), con un
// elemento facoltativo a destra (un link o un pulsante compatto).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Proprieta = { testo: string; destra?: ReactNode };

export function TitoloSezione({ testo, destra }: Proprieta) {
  const tema = useTheme();

  return (
    <View style={stili.riga}>
      <Text accessibilityRole="header" style={[stili.testo, { color: tema.testoForte }]}>
        {testo}
      </Text>
      {destra}
    </View>
  );
}

const stili = StyleSheet.create({
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  testo: { ...Tipografia.titoloSezione, flexShrink: 1 },
});
