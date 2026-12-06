// Intestazione dei mockup: blu con sfumatura a 165°, angoli inferiori
// arrotondati, titolo bianco, sottotitolo piccolo e, se serve, il pulsante
// indietro quadrato a sinistra.
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Raggi } from '@/constants/theme';

import { Icona } from './Icona';

const C = Colors.light;

type Proprieta = { titolo: string; sottotitolo?: string; onIndietro?: () => void };

// La sfumatura è nello stile di React Native, senza librerie: dove non è
// supportata resta il colore pieno.
const SFUMATURA = `linear-gradient(165deg, ${C.intestazioneDa} 0%, ${C.intestazioneA} 85%)`;
const SFONDO = {
  backgroundColor: C.intestazioneA,
  ...(Platform.OS === 'web'
    ? { backgroundImage: SFUMATURA }
    : { experimental_backgroundImage: SFUMATURA }),
} as ViewStyle;

export function Intestazione({ titolo, sottotitolo, onIndietro }: Proprieta) {
  return (
    <View style={[stili.intestazione, SFONDO]}>
      {onIndietro && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Indietro"
          onPress={onIndietro}
          style={stili.indietro}>
          <Icona nome="indietro" colore={C.testoSuIntestazione} dimensione={20} />
        </Pressable>
      )}
      <View style={stili.titoli}>
        <Text accessibilityRole="header" style={stili.titolo}>{titolo}</Text>
        {sottotitolo && <Text style={stili.sottotitolo}>{sottotitolo}</Text>}
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  intestazione: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: Raggi.intestazione,
    borderBottomRightRadius: Raggi.intestazione,
  },
  indietro: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.riquadro,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  titoli: { flex: 1 },
  titolo: { color: C.testoSuIntestazione, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  sottotitolo: { color: C.sottotitoloIntestazione, fontSize: 13, lineHeight: 18, marginTop: 4 },
});
