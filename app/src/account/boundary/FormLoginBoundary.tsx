import { Link, useSitemap, type Href, type SitemapType } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import type { ErroriAccesso } from '@/account/validazione/accesso';

import { stili } from './formLogin.stili';

export default function FormLoginBoundary() {
  const sitemap = useSitemap();
  const [email, impostaEmail] = useState('');
  const [password, impostaPassword] = useState('');
  const [erroriCampi, impostaErroriCampi] = useState<ErroriAccesso>({});
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  function percorsoDisponibile(percorso: string, route: SitemapType | null = sitemap): boolean {
    if (!route) return false;

    const indirizzo = typeof route.href === 'string'
      ? route.href.replace(/\/\([^/]+\)(?=\/|$)/g, '')
      : route.href.pathname;

    return indirizzo === percorso ||
      route.children.some((figlia) => percorsoDisponibile(percorso, figlia));
  }

  async function accedi() {
    if (invioInCorso.current) return;

    Keyboard.dismiss();
    invioInCorso.current = true;
    impostaInvio(true);
    impostaErroriCampi({});
    impostaErrore(undefined);

    try {
      const esito = await AutenticazioneControl.accedi(email, password);
      if (esito.ok) {
        // Il layout osserva la sessione e gestisce la destinazione dopo l'accesso.
        impostaPassword('');
      } else if ('erroriCampi' in esito) {
        impostaErroriCampi(esito.erroriCampi);
      } else {
        impostaErrore(esito.errore);
      }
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
        <ScrollView
          style={stili.schermata}
          contentContainerStyle={stili.contenuto}
          keyboardShouldPersistTaps="handled">
          <View style={stili.intestazione}>
            <Text accessibilityLabel="FantaD" style={stili.marchio}>
              Fanta<Text style={stili.accento}>D</Text>
            </Text>
            <Text style={stili.sottotitolo}>Il fantacalcio della Serie D</Text>
            <Text accessibilityRole="header" style={stili.titolo}>Accedi</Text>
            <Text style={stili.sottotitolo}>Entra con il tuo account per giocare nelle tue leghe.</Text>
          </View>

          <View style={stili.modulo}>
            <View style={stili.campo}>
              <Text style={stili.etichetta}>Email</Text>
              <TextInput
                accessibilityLabel="Email"
                accessibilityHint={erroriCampi.email}
                testID="login-email"
                style={[stili.input, erroriCampi.email && stili.inputErrore]}
                placeholder="nome@email.it"
                placeholderTextColor={stili.sottotitolo.color}
                autoComplete="email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!invio}
                value={email}
                onChangeText={(testo) => {
                  impostaEmail(testo);
                  impostaErroriCampi((correnti) => ({ ...correnti, email: undefined }));
                  impostaErrore(undefined);
                }}
              />
              {erroriCampi.email && (
                <Text accessibilityLiveRegion="polite" style={stili.testoErrore}>
                  {erroriCampi.email}
                </Text>
              )}
            </View>

            <View style={stili.campo}>
              <Text style={stili.etichetta}>Password</Text>
              <TextInput
                accessibilityLabel="Password"
                accessibilityHint={erroriCampi.password}
                testID="login-password"
                style={[stili.input, erroriCampi.password && stili.inputErrore]}
                placeholder="La tua password"
                placeholderTextColor={stili.sottotitolo.color}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                editable={!invio}
                returnKeyType="go"
                value={password}
                onChangeText={(testo) => {
                  impostaPassword(testo);
                  impostaErroriCampi((correnti) => ({ ...correnti, password: undefined }));
                  impostaErrore(undefined);
                }}
                onSubmitEditing={accedi}
              />
              {erroriCampi.password && (
                <Text accessibilityLiveRegion="polite" style={stili.testoErrore}>
                  {erroriCampi.password}
                </Text>
              )}
            </View>

            {percorsoDisponibile('/recupero-credenziali') && (
              <Link href={'/recupero-credenziali' as Href} style={[stili.link, stili.recupero]}>
                Hai smarrito le credenziali?
              </Link>
            )}

            {errore && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.testoErrore}>
                {errore}
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Accedi"
              accessibilityState={{ busy: invio, disabled: invio }}
              testID="login-accedi"
              disabled={invio}
              onPress={accedi}
              style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
              {invio ? <ActivityIndicator color={stili.testoPulsante.color} /> : (
                <Text style={stili.testoPulsante}>Accedi</Text>
              )}
            </Pressable>
          </View>

          {percorsoDisponibile('/registrazione') && (
            <Text style={[stili.sottotitolo, stili.piede]}>
              Non hai un account?{' '}
              <Link href={'/registrazione' as Href} style={stili.link}>Registrati</Link>
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
