// Tessera dei mockup: riquadro bianco con un'icona in un quadratino colorato,
// un titolo e una riga di descrizione ("Schede · Giornata 11", "Invita utenti ·
// Invito via email"). Porta a un'altra schermata (href) o esegue un'azione.
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icona, type NomeIcona } from './Icona';
import { stileDi } from './Pulsante';

type Proprieta = {
  icona: NomeIcona;
  titolo: string;
  descrizione?: string;
  tono?: 'blu' | 'arancione';
  href?: Href;
  onPress?: () => void;
  testID?: string;
};

export function Tessera({ icona, titolo, descrizione, tono = 'blu', href, onPress, testID }: Proprieta) {
  const tema = useTheme();
  const colori = tono === 'blu'
    ? { sfondo: tema.primarioChiaro, icona: tema.link }
    : { sfondo: tema.accentoChiaro, icona: tema.accentoTesto };

  const tessera = (
    <Pressable
      accessibilityRole={href ? 'link' : 'button'}
      accessibilityLabel={descrizione ? `${titolo}, ${descrizione}` : titolo}
      onPress={onPress}
      testID={testID}
      style={stileDi(href, (premuta) => [
        stili.tessera,
        { backgroundColor: tema.superficie, borderColor: tema.bordo },
        premuta && stili.premuta,
      ])}>
      <View style={[stili.icona, { backgroundColor: colori.sfondo }]}>
        <Icona nome={icona} colore={colori.icona} dimensione={20} />
      </View>
      <View style={stili.testi}>
        <Text style={[stili.titolo, { color: tema.testoForte }]}>{titolo}</Text>
        {descrizione && <Text style={[stili.descrizione, { color: tema.testoDebole }]}>{descrizione}</Text>}
      </View>
    </Pressable>
  );

  return href ? <Link href={href} asChild>{tessera}</Link> : tessera;
}

const stili = StyleSheet.create({
  tessera: {
    flex: 1,
    minWidth: 100,
    minHeight: 112,
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderRadius: Raggi.grande,
  },
  premuta: { opacity: 0.85 },
  icona: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.medio,
  },
  testi: { gap: 2 },
  titolo: Tipografia.corpoForte,
  descrizione: Tipografia.piccolo,
});
