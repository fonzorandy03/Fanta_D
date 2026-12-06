// Logo FantaD (pallone con la D e scritta). L'immagine ha lo sfondo bianco.
import { Image, StyleSheet } from 'react-native';

const RAPPORTO = 1180 / 400;

export function Logo({ altezza = 80 }: { altezza?: number }) {
  return (
    <Image
      accessibilityLabel="FantaD"
      accessibilityRole="image"
      resizeMode="contain"
      source={require('../../../assets/images/logo-fantad.png')}
      style={[stili.logo, { height: altezza, width: altezza * RAPPORTO }]}
    />
  );
}

const stili = StyleSheet.create({
  logo: { alignSelf: 'center', maxWidth: '100%' },
});
