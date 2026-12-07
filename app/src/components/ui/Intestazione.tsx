// Intestazione dei mockup: blu scura con sfumatura, angoli inferiori
// arrotondati, titolo bianco, sottotitolo piccolo e, se serve, il pulsante
// indietro quadrato a sinistra.
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CampanellaNotifiche } from '@/notifiche/boundary/CampanellaNotifiche';

import { Icona } from './Icona';

type Proprieta = {
  titolo: string;
  sottotitolo?: string;
  /** Riga piccola sopra il titolo, per esempio il saluto della Home. */
  soprattitolo?: string;
  onIndietro?: () => void;
  notifiche?: boolean;
  /** Contenuto sotto i titoli, separato da una linea sottile (la partita della Home). */
  children?: ReactNode;
};

export function Intestazione({ titolo, sottotitolo, soprattitolo, onIndietro, notifiche, children }: Proprieta) {
  const tema = useTheme();
  // la Home (che ha il saluto sopra il titolo) ha gli angoli più tondi
  const raggio = soprattitolo ? Raggi.intestazioneHome : Raggi.intestazione;
  const sfumatura = `linear-gradient(165deg, ${tema.intestazioneDa} 0%, ${tema.intestazioneA} 85%)`;
  // la sfumatura è nello stile di React Native, senza librerie: dove non è
  // supportata resta il colore pieno
  const sfondo = {
    backgroundColor: tema.intestazioneA,
    ...(Platform.OS === 'web' ? { backgroundImage: sfumatura } : { experimental_backgroundImage: sfumatura }),
  } as ViewStyle;

  return (
    <View style={[stili.intestazione, { borderBottomLeftRadius: raggio, borderBottomRightRadius: raggio }, sfondo]}>
      <SafeAreaView edges={['top', 'left', 'right']} style={stili.riga}>
        {onIndietro && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Indietro"
            onPress={onIndietro}
            style={({ pressed }) => [stili.indietro, pressed && stili.premuto]}>
            <Icona nome="indietro" colore={tema.testoSuIntestazione} dimensione={20} />
          </Pressable>
        )}
        <View style={stili.titoli}>
          {soprattitolo && (
            <Text style={[stili.sottotitolo, { color: tema.testoSuIntestazione }]}>{soprattitolo}</Text>
          )}
          <Text accessibilityRole="header" style={[stili.titolo, { color: tema.testoSuIntestazione }]}>
            {titolo}
          </Text>
          {sottotitolo && (
            <Text style={[stili.sottotitolo, { color: tema.testoSuIntestazione }]}>{sottotitolo}</Text>
          )}
        </View>
        {notifiche && <CampanellaNotifiche />}
      </SafeAreaView>
      {children && <View style={stili.sotto}>{children}</View>}
    </View>
  );
}

const stili = StyleSheet.create({
  intestazione: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  indietro: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.medio,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  premuto: { opacity: 0.7 },
  sotto: { marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.16)' },
  titoli: { flex: 1 },
  titolo: Tipografia.titoloSchermata,
  sottotitolo: { ...Tipografia.sottotitolo, opacity: 0.85 },
});
