import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type FoglioConfermaProps = {
  visibile: boolean;
  titolo: string;
  testo: string;
  etichettaConferma: string;
  onConferma: () => void;
  onAnnulla: () => void;
  pericoloso?: boolean;
  caricamento?: boolean;
  errore?: string;
  /** Contenuto in più tra il testo e l'errore, per esempio un campo da compilare. */
  children?: ReactNode;
};

export function FoglioConferma({
  visibile,
  titolo,
  testo,
  etichettaConferma,
  onConferma,
  onAnnulla,
  pericoloso = false,
  caricamento = false,
  errore,
  children,
}: FoglioConfermaProps) {
  const tema = useTheme();
  const areeSicure = useSafeAreaInsets();
  const coloreAzione = pericoloso ? tema.danger : tema.primary;

  return (
    <Modal
      animationType="slide"
      onRequestClose={onAnnulla}
      transparent
      visible={visibile}>
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={stili.contenitore}>
        <Pressable
          accessibilityLabel="Chiudi finestra di conferma"
          accessibilityRole="button"
          disabled={caricamento}
          onPress={onAnnulla}
          style={[stili.overlay, { backgroundColor: tema.text, opacity: 0.45 }]}
        />
        <View accessibilityRole="alert" style={[stili.foglio, {
          backgroundColor: tema.background,
          paddingBottom: Math.max(Spacing.five, areeSicure.bottom + Spacing.three),
        }]}>
          <ThemedText accessibilityRole="header" type="subtitle" style={stili.titolo}>
            {titolo}
          </ThemedText>
          <ThemedText style={{ color: tema.textSecondary }}>{testo}</ThemedText>
          {children}
          {errore && <ThemedText accessibilityRole="alert" style={{ color: tema.danger }}>{errore}</ThemedText>}
          <View style={stili.azioni}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Annulla"
              disabled={caricamento}
              onPress={onAnnulla}
              style={[stili.pulsante, { borderColor: tema.textSecondary }]}
              testID="conferma-annulla">
              <ThemedText type="smallBold">Annulla</ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={etichettaConferma}
              accessibilityState={{ busy: caricamento, disabled: caricamento }}
              disabled={caricamento}
              onPress={onConferma}
              style={[stili.pulsante, { backgroundColor: coloreAzione, borderColor: coloreAzione }]}
              testID="conferma-azione">
              {caricamento ? (
                <ActivityIndicator color={tema.textOnAction} />
              ) : (
                <ThemedText type="smallBold" style={{ color: tema.textOnAction }}>
                  {etichettaConferma}
                </ThemedText>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const stili = StyleSheet.create({
  contenitore: { flex: 1, justifyContent: 'flex-end' },
  overlay: StyleSheet.absoluteFill,
  foglio: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: Spacing.three,
    padding: Spacing.four,
    paddingBottom: Spacing.five,
  },
  titolo: { fontSize: 22, lineHeight: 28 },
  azioni: { flexDirection: 'row', gap: Spacing.two },
  pulsante: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: Spacing.two,
  },
});
