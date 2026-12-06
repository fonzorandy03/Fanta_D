// Pulsanti dei mockup: quello principale è pieno, blu e largo, in fondo alla
// schermata; il secondario è bianco con il bordo (blu o neutro) o rosso.
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icona, type NomeIcona } from './Icona';

type Proprieta = {
  etichetta: string;
  onPress: () => void;
  icona?: NomeIcona;
  disabilitato?: boolean;
  caricamento?: boolean;
  testID?: string;
};

export function PulsantePrincipale({
  etichetta,
  onPress,
  icona,
  disabilitato,
  caricamento,
  testID,
}: Proprieta) {
  const tema = useTheme();
  const spento = disabilitato || caricamento;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etichetta}
      accessibilityState={{ disabled: !!spento, busy: !!caricamento }}
      disabled={spento}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        stili.pulsante,
        { backgroundColor: tema.primary },
        spento && stili.spento,
        pressed && stili.premuto,
      ]}>
      {caricamento ? (
        <ActivityIndicator color={tema.textOnAction} />
      ) : (
        <View style={stili.contenuto}>
          {icona && <Icona nome={icona} colore={tema.textOnAction} />}
          <Text style={[stili.testo, { color: tema.textOnAction }]}>{etichetta}</Text>
        </View>
      )}
    </Pressable>
  );
}

type PropSecondario = Omit<Proprieta, 'caricamento'> & {
  tono?: 'neutro' | 'blu' | 'pericolo';
};

export function PulsanteSecondario({
  etichetta,
  onPress,
  icona,
  disabilitato,
  tono = 'neutro',
  testID,
}: PropSecondario) {
  const tema = useTheme();
  const colore = tono === 'blu' ? tema.link : tono === 'pericolo' ? tema.danger : tema.testoForte;
  const bordo = tono === 'blu' ? tema.link : tono === 'pericolo' ? tema.danger : tema.bordo;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etichetta}
      accessibilityState={{ disabled: !!disabilitato }}
      disabled={disabilitato}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        stili.pulsante,
        stili.secondario,
        { backgroundColor: tema.superficie, borderColor: bordo },
        disabilitato && stili.spento,
        pressed && stili.premuto,
      ]}>
      <View style={stili.contenuto}>
        {icona && <Icona nome={icona} colore={colore} />}
        <Text style={[stili.testo, { color: colore }]}>{etichetta}</Text>
      </View>
    </Pressable>
  );
}

const stili = StyleSheet.create({
  pulsante: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Raggi.grande,
    paddingHorizontal: 16,
  },
  secondario: { borderWidth: 1.5 },
  contenuto: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testo: Tipografia.pulsante,
  spento: { opacity: 0.5 },
  premuto: { opacity: 0.85 },
});
