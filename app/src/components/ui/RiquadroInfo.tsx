// Riquadri dei mockup: informativo (azzurro), avviso (arancione) ed errore (rosso).
import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icona } from './Icona';

type Proprieta = PropsWithChildren<{ tono?: 'info' | 'avviso' | 'errore'; testID?: string }>;

export function RiquadroInfo({ tono = 'info', testID, children }: Proprieta) {
  const tema = useTheme();
  const colori = {
    info: { sfondo: tema.primarioChiaro, testo: tema.link, icona: 'info' as const },
    avviso: { sfondo: tema.accentoChiaro, testo: tema.accentoTesto, icona: 'info' as const },
    errore: { sfondo: tema.pericoloChiaro, testo: tema.danger, icona: 'avviso' as const },
  }[tono];

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole={tono === 'errore' ? 'alert' : undefined}
      style={[stili.riquadro, { backgroundColor: colori.sfondo }]}>
      <Icona nome={colori.icona} colore={colori.testo} dimensione={18} />
      <Text style={[stili.testo, { color: colori.testo }]}>{children}</Text>
    </View>
  );
}

const stili = StyleSheet.create({
  riquadro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: Raggi.medio,
    padding: 14,
  },
  testo: { ...Tipografia.piccoloForte, flex: 1 },
});
