// Modulo "Crea nuova lega" (mockup FD-MU-7), solo la parte del nome.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { validaNomeLega } from '@/leghe/validazione/nomeLega';

const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';

type ErroreCampo = { campo: string; messaggio: string };

function tornaAllaHome() {
  router.replace('/');
}

// UC-FD-01 5.a1 e 5.a2: messaggio di errore, poi la home
function segnalaSalvataggioNonRiuscito() {
  if (Platform.OS === 'web') {
    // Alert di React Native non mostra nulla sul web
    window.alert(MESSAGGIO_SALVATAGGIO);
    tornaAllaHome();
    return;
  }
  Alert.alert(MESSAGGIO_SALVATAGGIO, undefined, [{ text: 'OK', onPress: tornaAllaHome }], {
    cancelable: false,
  });
}

async function leggiErroriCampi(errore: unknown): Promise<ErroreCampo[] | undefined> {
  if (!(errore instanceof FunctionsHttpError) || errore.context.status !== 400) return undefined;
  const corpo = await errore.context.json().catch(() => null);
  return Array.isArray(corpo?.errori) && corpo.errori.length > 0 ? corpo.errori : undefined;
}

export default function FormCreazioneLegaBoundary() {
  const [nomeLega, impostaNomeLega] = useState('');
  const [erroreNome, impostaErroreNome] = useState<string>();
  const [altroErrore, impostaAltroErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  async function salva() {
    if (invioInCorso.current) return;

    Keyboard.dismiss();
    impostaErroreNome(undefined);
    impostaAltroErrore(undefined);

    const validazione = validaNomeLega(nomeLega);
    if (!validazione.ok) {
      impostaErroreNome(validazione.errore);
      return;
    }

    invioInCorso.current = true;
    impostaInvio(true);
    try {
      const { supabase } = await import('@/lib/supabase');
      const { error } = await supabase.functions.invoke('leghe', {
        body: { nomeLega: validazione.nome },
      });

      if (!error) {
        tornaAllaHome();
        return;
      }

      const errori = await leggiErroriCampi(error);
      if (!errori) {
        segnalaSalvataggioNonRiuscito();
        return;
      }
      impostaErroreNome(errori.find((e) => e.campo === 'nomeLega')?.messaggio);
      impostaAltroErrore(errori.find((e) => e.campo !== 'nomeLega')?.messaggio);
    } catch {
      segnalaSalvataggioNonRiuscito();
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={stili.schermata}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={stili.intestazione}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Indietro"
            onPress={() => (router.canGoBack() ? router.back() : tornaAllaHome())}
            style={stili.indietro}>
            <Text style={stili.freccia}>‹</Text>
          </Pressable>
          <Text accessibilityRole="header" style={stili.titolo}>
            Crea nuova lega
          </Text>
        </View>

        <ScrollView
          style={stili.schermata}
          contentContainerStyle={stili.contenuto}
          keyboardShouldPersistTaps="handled">
          <View style={stili.campo}>
            <Text style={stili.etichetta}>Nome della lega</Text>
            <TextInput
              testID="nomeLega"
              accessibilityLabel="Nome della lega"
              accessibilityHint={erroreNome}
              value={nomeLega}
              onChangeText={(testo) => {
                impostaNomeLega(testo);
                impostaErroreNome(undefined);
              }}
              onSubmitEditing={salva}
              editable={!invio}
              returnKeyType="done"
              style={[stili.input, erroreNome !== undefined && stili.inputErrore]}
            />
            {erroreNome && (
              <Text accessibilityRole="alert" style={stili.testoErrore}>
                {erroreNome}
              </Text>
            )}
          </View>

          <View style={stili.avviso}>
            <Text style={stili.testoAvviso}>
              Creando la lega ne diventerai il Presidente di Lega e potrai invitare altri utenti.
            </Text>
          </View>

          <View style={stili.piede}>
            {altroErrore && (
              <Text accessibilityRole="alert" style={stili.testoErrore}>
                {altroErrore}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: invio, busy: invio }}
              disabled={invio}
              onPress={salva}
              style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
              {invio ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={stili.testoPulsante}>Salva</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  contenuto: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    padding: 20,
    gap: 16,
  },
  campo: { gap: 4 },
  etichetta: { color: '#2E323B', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  input: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    color: '#2E323B',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  inputErrore: { borderWidth: 1.5, borderColor: '#B3261E' },
  testoErrore: { color: '#B3261E', fontSize: 13, lineHeight: 18 },
  avviso: { borderRadius: 12, padding: 14, backgroundColor: '#E4EDF7' },
  testoAvviso: { color: '#1F5F99', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  piede: { marginTop: 'auto', gap: 8 },
  pulsante: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#1F5F99',
  },
  pulsantePremuto: { backgroundColor: '#184C7A' },
  testoPulsante: { color: '#FFFFFF', fontSize: 16, lineHeight: 20, fontWeight: '700' },
});
