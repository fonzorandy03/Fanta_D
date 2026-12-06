import { Slot, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AccessoRoutes from '@/components/accesso-routes';
import { PulsanteSecondario } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function AdminLayout() {
  const tema = useTheme();
  const percorso = usePathname();

  return (
    <AccessoRoutes accesso="amministratore">
      <View style={stili.contenuto}>
        <Slot />
        <SafeAreaView edges={['bottom', 'left', 'right']}
          style={{ backgroundColor: tema.superficie, borderTopColor: tema.bordo, borderTopWidth: StyleSheet.hairlineWidth }}>
          <View style={stili.navigazione}>
            <PulsanteSecondario etichetta="Utenti" href="/utenti" compatto icona="persone"
              tono={percorso === '/utenti' ? 'blu' : 'neutro'} />
            <PulsanteSecondario etichetta="Segnalazioni" href="/segnalazioni" compatto icona="avviso"
              tono={percorso === '/segnalazioni' ? 'blu' : 'neutro'} />
          </View>
        </SafeAreaView>
      </View>
    </AccessoRoutes>
  );
}

const stili = StyleSheet.create({
  contenuto: { flex: 1 },
  navigazione: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap',
    alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth, padding: Spacing.two, gap: Spacing.two },
});
