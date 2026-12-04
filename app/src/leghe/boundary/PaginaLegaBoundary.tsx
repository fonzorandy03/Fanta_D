// PaginaLegaBoundary (RAD, mockup FD-MU-8), versione minima: nome della lega e ritorno.
// Il resto della schermata appartiene ad altre card.
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PaginaLegaBoundary() {
  // il nome arriva dall'elenco della Home insieme all'id nella route
  const { nome } = useLocalSearchParams<{ id: string; nome?: string }>();

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <View style={stili.intestazione}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Indietro"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={stili.indietro}>
          <Text style={stili.freccia}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={stili.titolo}>
          {nome}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  intestazione: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 20,
    backgroundColor: '#1F5F99',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  indietro: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  freccia: { color: '#FFFFFF', fontSize: 28, lineHeight: 32 },
  titolo: { flex: 1, color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '800' },
});
