// Campo di testo dei mockup: etichetta sopra, casella alta 50 con bordo 1,5,
// messaggio d'errore rosso con icona sotto. Le proprietà della casella
// (tastiera, testo nascosto, …) passano così come sono.
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { MessaggioErrore } from './MessaggioErrore';

type Proprieta = Omit<TextInputProps, 'style'> & {
  etichetta: string;
  errore?: string;
};

export function CampoTesto({ etichetta, errore, accessibilityLabel, ...casella }: Proprieta) {
  const tema = useTheme();

  return (
    <View style={stili.campo}>
      <Text style={[stili.etichetta, { color: tema.testoForte }]}>{etichetta}</Text>
      <TextInput
        accessibilityLabel={accessibilityLabel ?? etichetta}
        accessibilityHint={errore}
        placeholderTextColor={tema.testoDebole}
        style={[
          stili.casella,
          {
            color: tema.testoForte,
            backgroundColor: tema.superficie,
            borderColor: errore ? tema.danger : tema.bordo,
          },
        ]}
        {...casella}
      />
      {errore && <MessaggioErrore testo={errore} />}
    </View>
  );
}

const stili = StyleSheet.create({
  campo: { gap: 6 },
  etichetta: Tipografia.piccoloForte,
  casella: {
    height: 50,
    borderWidth: 1.5,
    borderRadius: Raggi.medio,
    paddingHorizontal: 14,
    fontSize: 16,
  },
});
