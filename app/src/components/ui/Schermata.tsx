// Impalcatura delle schermate dei mockup: sfondo grigio, intestazione blu,
// contenuto che scorre e, se serve, il pulsante principale fisso in fondo.
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Intestazione } from './Intestazione';

type Proprieta = PropsWithChildren<{
  titolo: string;
  sottotitolo?: string;
  soprattitolo?: string;
  onIndietro?: () => void;
  notifiche?: boolean;
  /** Contenuto dentro l'intestazione, sotto i titoli. */
  nellIntestazione?: ReactNode;
  /** Pulsante principale, largo, fisso in fondo alla schermata. */
  piede?: ReactNode;
  /** Passa a ScrollView, per esempio per il "tira per aggiornare". */
  refreshControl?: React.ReactElement<object>;
  testID?: string;
}>;

export function Schermata({
  titolo,
  sottotitolo,
  soprattitolo,
  onIndietro,
  notifiche,
  nellIntestazione,
  piede,
  refreshControl,
  testID,
  children,
}: Proprieta) {
  const tema = useTheme();

  return (
    <KeyboardAvoidingView
      style={[stili.schermata, { backgroundColor: tema.sfondo }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Intestazione
        titolo={titolo}
        sottotitolo={sottotitolo}
        soprattitolo={soprattitolo}
        onIndietro={onIndietro}
        notifiche={notifiche}>
        {nellIntestazione}
      </Intestazione>
      <ScrollView
        testID={testID}
        refreshControl={refreshControl}
        style={stili.schermata}
        contentContainerStyle={stili.contenuto}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {piede && (
        <SafeAreaView edges={['bottom', 'left', 'right']}>
          <View style={stili.piede}>{piede}</View>
        </SafeAreaView>
      )}
    </KeyboardAvoidingView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1 },
  contenuto: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: 20,
    gap: 16,
  },
  piede: { alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth, padding: 20, paddingTop: 8 },
});
