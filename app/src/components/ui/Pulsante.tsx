// Pulsanti dei mockup: quello principale è pieno, blu e largo, in fondo alla
// schermata; il secondario è bianco con il bordo (blu o neutro) o rosso.
import { Link, type Href } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icona, type NomeIcona } from './Icona';

type Proprieta = {
  etichetta: string;
  /** Un pulsante agisce (onPress) oppure porta a un'altra schermata (href). */
  onPress?: () => void;
  href?: Href;
  /** Più basso e a pillola, per i pulsanti accanto a un titolo di sezione. */
  compatto?: boolean;
  icona?: NomeIcona;
  disabilitato?: boolean;
  caricamento?: boolean;
  /** "accento" è il pulsante arancione (testo scuro: il bianco sull'arancione non si legge). */
  tono?: 'primario' | 'accento';
  testID?: string;
  /** Nome per i lettori di schermo, se serve più contesto del testo visibile ("Rimuovi mario"). */
  accessibilityLabel?: string;
  /** Ruolo per i lettori di schermo; di norma "link" con href e "button" senza. */
  ruolo?: 'button' | 'link';
};

export function PulsantePrincipale({
  etichetta,
  onPress,
  href,
  compatto,
  icona,
  disabilitato,
  caricamento,
  tono = 'primario',
  testID,
  ruolo,
  accessibilityLabel,
}: Proprieta) {
  const tema = useTheme();
  const spento = disabilitato || caricamento;
  const sfondo = tono === 'accento' ? tema.accento : tema.primary;
  const testo = tono === 'accento' ? tema.accentoSuAccento : tema.textOnAction;

  return conCollegamento(href, (
    <Pressable
      accessibilityRole={ruolo ?? (href ? 'link' : 'button')}
      accessibilityLabel={accessibilityLabel ?? etichetta}
      accessibilityState={{ disabled: !!spento, busy: !!caricamento }}
      disabled={spento}
      onPress={onPress}
      testID={testID}
      style={stileDi(href, (premuto) => [
        stili.pulsante,
        compatto && stili.compatto,
        { backgroundColor: sfondo },
        spento && stili.spento,
        premuto && stili.premuto,
      ])}>
      {caricamento ? (
        <ActivityIndicator color={testo} />
      ) : (
        <View style={stili.contenuto}>
          {icona && <Icona nome={icona} colore={testo} />}
          <Text style={[stili.testo, { color: testo }]}>{etichetta}</Text>
        </View>
      )}
    </Pressable>
  ));
}

type PropSecondario = Omit<Proprieta, 'caricamento' | 'tono'> & {
  tono?: 'neutro' | 'blu' | 'pericolo';
};

export function PulsanteSecondario({
  etichetta,
  onPress,
  href,
  compatto,
  icona,
  disabilitato,
  tono = 'neutro',
  testID,
  accessibilityLabel,
}: PropSecondario) {
  const tema = useTheme();
  const colore = tono === 'blu' ? tema.link : tono === 'pericolo' ? tema.danger : tema.testoForte;
  const bordo = tono === 'blu' ? tema.link : tono === 'pericolo' ? tema.danger : tema.bordo;

  return conCollegamento(href, (
    <Pressable
      accessibilityRole={href ? 'link' : 'button'}
      accessibilityLabel={accessibilityLabel ?? etichetta}
      accessibilityState={{ disabled: !!disabilitato }}
      disabled={disabilitato}
      onPress={onPress}
      testID={testID}
      style={stileDi(href, (premuto) => [
        stili.pulsante,
        compatto && stili.compatto,
        stili.secondario,
        { backgroundColor: tema.superficie, borderColor: bordo },
        disabilitato && stili.spento,
        premuto && stili.premuto,
      ])}>
      <View style={stili.contenuto}>
        {icona && <Icona nome={icona} colore={colore} />}
        <Text style={[stili.testo, { color: colore }]}>{etichetta}</Text>
      </View>
    </Pressable>
  ));
}

// Dentro un Link (asChild) lo stile deve essere un solo oggetto, non una
// funzione né un elenco: il Link non li risolve e perderebbe lo stile. Il feedback al tocco
// (più chiaro) c'è solo sui pulsanti che non sono collegamenti.
export function stileDi(href: Href | undefined, stile: (premuto: boolean) => StyleProp<ViewStyle>) {
  return href ? StyleSheet.flatten(stile(false)) : ({ pressed }: { pressed: boolean }) => stile(pressed);
}

function conCollegamento(href: Href | undefined, pulsante: React.ReactElement) {
  return href ? <Link href={href} asChild>{pulsante}</Link> : pulsante;
}

const stili = StyleSheet.create({
  pulsante: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Raggi.grande,
    paddingHorizontal: 16,
  },
  compatto: { minHeight: 44, borderRadius: Raggi.pillola, paddingHorizontal: 16 },
  secondario: { borderWidth: 1.5 },
  contenuto: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testo: Tipografia.pulsante,
  spento: { opacity: 0.5 },
  premuto: { opacity: 0.85 },
});
