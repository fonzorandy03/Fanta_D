// Errore rosso sotto il campo, con l'icona.
import { StyleSheet, Text, View } from 'react-native';

import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icona } from './Icona';

export function MessaggioErrore({ testo }: { testo: string }) {
  const tema = useTheme();

  return (
    <View style={stili.riga}>
      <Icona nome="avviso" colore={tema.danger} dimensione={16} />
      <Text accessibilityRole="alert" style={[stili.testo, { color: tema.danger }]}>
        {testo}
      </Text>
    </View>
  );
}

const stili = StyleSheet.create({
  riga: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  testo: { ...Tipografia.errore, flex: 1 },
});
