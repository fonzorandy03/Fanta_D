// HomeBoundary (RAD, mockup FD-MU-6): dashboard (FD-RF-33) e sezione "Le mie leghe".
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';
import { SezioneLeMieLeghe } from '@/leghe/boundary/SezioneLeMieLeghe';
import { SezioneDashboard } from '@/punteggi/boundary/SezioneDashboard';

export default function HomeBoundary() {
  const margini = useSafeAreaInsets();
  const [inPrimoPiano, impostaInPrimoPiano] = useState(false);

  // il testo chiaro nella barra di stato vale solo mentre la Home è in primo piano
  useFocusEffect(
    useCallback(() => {
      impostaInPrimoPiano(true);
      return () => impostaInPrimoPiano(false);
    }, []),
  );

  return (
    <View style={stili.schermata}>
      {inPrimoPiano && <StatusBar style="light" />}
      <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
        <SezioneDashboard />
        <View style={stili.colonna}>
          <SezioneLeMieLeghe />
        </View>
      </ScrollView>
      {/* resta blu dietro la barra di stato anche quando la testata scorre via */}
      <View style={[stili.fasciaStato, { height: margini.top }]} />
    </View>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  contenuto: { paddingBottom: BottomTabInset + Spacing.three },
  colonna: { alignSelf: 'center', width: '100%', maxWidth: 600, padding: 20 },
  fasciaStato: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: '#1F5F99' },
});
