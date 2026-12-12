import { Link, useRouter } from 'expo-router';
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
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { EsitoRegistrazione } from '@/account/control/RegistrazioneControl';
import {
  validaRegistrazione,
  type DatiRegistrazione,
  type ErroriRegistrazione,
} from '@/account/validazione/registrazione';

import { stili } from './formRegistrazione.stili';

type Props = {
  registra: (dati: DatiRegistrazione) => Promise<EsitoRegistrazione>;
  vaiAllaSceltaSquadra: () => void;
};

type DefinizioneCampo = {
  chiave: keyof DatiRegistrazione;
  etichetta: string;
  id: string;
  input: Pick<TextInputProps, 'autoComplete' | 'keyboardType' | 'secureTextEntry'>;
};

const campi: DefinizioneCampo[] = [
  { chiave: 'nomeUtente', etichetta: 'Nome utente', id: 'nome-utente', input: { autoComplete: 'username' } },
  { chiave: 'email', etichetta: 'Email', id: 'email', input: { autoComplete: 'email', keyboardType: 'email-address' } },
  { chiave: 'password', etichetta: 'Password', id: 'password', input: { autoComplete: 'new-password', secureTextEntry: true } },
  { chiave: 'confermaPassword', etichetta: 'Conferma password', id: 'conferma-password', input: { autoComplete: 'new-password', secureTextEntry: true } },
];

const datiIniziali: DatiRegistrazione = {
  nomeUtente: '',
  email: '',
  password: '',
  confermaPassword: '',
};

export default function FormRegistrazioneBoundary({ registra, vaiAllaSceltaSquadra }: Props) {
  const router = useRouter();
  const [dati, impostaDati] = useState(datiIniziali);
  const [erroriCampi, impostaErroriCampi] = useState<ErroriRegistrazione>({});
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const [attendeConferma, impostaAttendeConferma] = useState(false);
  const invioInCorso = useRef(false);

  async function continua() {
    if (invioInCorso.current || attendeConferma) return;

    Keyboard.dismiss();
    const errori = validaRegistrazione(dati);
    impostaErroriCampi(errori);
    impostaErrore(undefined);
    if (Object.keys(errori).length > 0) return;

   invioInCorso.current = true;
    impostaInvio(true);
    try {
      const esito = await registra(dati);
      if (esito.ok) {
        if (esito.dati.stato === 'autenticato') vaiAllaSceltaSquadra();
        else impostaAttendeConferma(true);
      } else if ('erroriCampi' in esito) {
        impostaErroriCampi(esito.erroriCampi);
      } else {
        impostaErrore(esito.errore);
      }
    } catch {
      impostaErrore('Si è verificato un errore durante il salvataggio. Riprova più tardi.');
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={stili.schermata} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={stili.schermata}
          contentContainerStyle={stili.contenuto}
          keyboardShouldPersistTaps="handled">
          <View style={stili.intestazione}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Torna indietro"
              testID="registrazione-indietro"
              style={stili.indietro}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
              <Text style={stili.freccia}>‹</Text>
            </Pressable>
            <View style={stili.titoli}>
              <Text accessibilityRole="header" style={stili.titolo}>Crea il tuo account</Text>
              <Text style={stili.sottotitolo}>Passo 1 di 2: dati dell’account</Text>
            </View>
          </View>

          <View style={stili.modulo}>
            {campi.map(({ chiave, etichetta, id, input }) => {
              const erroreCampo = erroriCampi[chiave];

              return (
                <View key={chiave} style={stili.campo}>
                  <Text style={stili.etichetta}>{etichetta}</Text>
                  <TextInput
                    {...input}
                    accessibilityLabel={etichetta}
                    accessibilityHint={erroreCampo}
                    testID={`registrazione-${id}`}
                    style={[stili.input, erroreCampo && stili.inputErrore]}
                    value={dati[chiave]}
                    editable={!invio && !attendeConferma}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={(valore) => {
                      impostaDati((correnti) => ({ ...correnti, [chiave]: valore }));
                      impostaErrore(undefined);
                      impostaErroriCampi((correnti) => {
                        const aggiornati = { ...correnti };
                        delete aggiornati[chiave];
                        if (chiave === 'password') delete aggiornati.confermaPassword;
                        return aggiornati;
                      });
                    }}
                  />
                  {erroreCampo && (
                    <Text accessibilityLiveRegion="polite" style={stili.testoErrore}>
                      {erroreCampo}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>

          <View style={stili.piede}>
            {attendeConferma && (
              <>
                <Text accessibilityLiveRegion="polite" style={stili.nota}>
                  Conferma l’account tramite la tua email, poi accedi per scegliere la squadra del cuore.
                </Text>
                <Link href="/login" replace style={stili.linkAccesso}>Vai all’accesso</Link>
              </>
            )}
            {errore && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.testoErrore}>
                {errore}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continua"
              accessibilityState={{ busy: invio, disabled: invio || attendeConferma }}
              testID="registrazione-continua"
              disabled={invio || attendeConferma}
              onPress={continua}
              style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
              {invio ? <ActivityIndicator color={stili.testoPulsante.color} /> : (
                <Text style={stili.testoPulsante}>Continua</Text>
              )}
            </Pressable>
            <Text style={stili.nota}>
              Al passo successivo potrai scegliere la tua squadra del cuore.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
