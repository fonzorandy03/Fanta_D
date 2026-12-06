import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

export default function GestioneUtentiBoundary() {
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <SafeAreaView style={[stili.schermata, { backgroundColor: colors.background }]}>
      <View style={stili.contenuto}>
        <Text style={{ color: colors.textSecondary }}>Amministrazione</Text>
        <Text accessibilityRole="header" style={[stili.titolo, { color: colors.text }]}>Utenti</Text>
      </View>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1 },
  contenuto: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  titolo: { fontSize: 24, fontWeight: '700' },
});
