import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';

import { stili } from './formLogin.stili';

export default function ProfiloBoundary() {
  const inCorso = useRef(false);
  const [uscita, impostaUscita] = useState(false);
  const [errore, impostaErrore] = useState<string>();

  async function esci() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaUscita(true);
    impostaErrore(undefined);
    try {
      const esito = await AutenticazioneControl.esci();
      if (!esito.ok) impostaErrore(esito.errore);
    } finally {
      inCorso.current = false;
      impostaUscita(false);
    }
  }

  return (
    <SafeAreaView style={stili.schermata}>
      <View style={[stili.contenuto, stiliProfilo.contenuto]}>
        <Text accessibilityRole="header" style={stili.titolo}>Profilo</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: uscita, disabled: uscita }}
          disabled={uscita}
          onPress={esci}
          style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
          <Text style={stili.testoPulsante}>{uscita ? 'Uscita in corso…' : 'Logout'}</Text>
        </Pressable>
        {errore && <Text accessibilityRole="alert" style={stili.testoErrore}>{errore}</Text>}
      </View>
    </SafeAreaView>
  );
}

const stiliProfilo = StyleSheet.create({
  contenuto: {
    gap: 16,
    paddingTop: Platform.OS === 'web' ? 84 : 16,
  },
});
