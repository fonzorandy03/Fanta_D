import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import type { InvitoInviato } from '@/leghe/dao/invitoDao';

const etichette: Record<string, string> = {
  inviato: 'Inviato',
  in_attesa_approvazione: 'In attesa di approvazione',
  accettato: 'Accettato',
  rifiutato: 'Rifiutato',
  scaduto: 'Scaduto',
  annullato: 'Annullato',
};

export default function FormInvitoBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();
  return <FormInvito key={idLega} idLega={idLega} />;
}

function FormInvito({ idLega }: { idLega: string }) {
  const invioInCorso = useRef(false);
  const [email, impostaEmail] = useState('');
  const [inviti, impostaInviti] = useState<InvitoInviato[]>();
  const [caricamento, impostaCaricamento] = useState(true);
  const [invio, impostaInvio] = useState(false);
  const [erroreElenco, impostaErroreElenco] = useState<string>();
  const [messaggio, impostaMessaggio] = useState<{ testo: string; errore: boolean }>();
  const [tentativo, impostaTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;
    void GestioneInvitoControl.elencoInviti(idLega).then((esito) => {
      if (!attivo) return;
      if (esito.ok) {
        impostaInviti(esito.dati);
        impostaErroreElenco(undefined);
      } else {
        impostaInviti(undefined);
        impostaErroreElenco(esito.errore);
      }
      impostaCaricamento(false);
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  function ricarica() {
    impostaCaricamento(true);
    impostaErroreElenco(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  async function invia() {
    if (invioInCorso.current || caricamento || !inviti) return;
    invioInCorso.current = true;
    impostaInvio(true);
    impostaMessaggio(undefined);
    try {
      const esito = await GestioneInvitoControl.inviaInvito(idLega, email);
      if (esito.ok) {
        impostaEmail('');
        impostaMessaggio({ testo: 'Invito inviato', errore: false });
        ricarica();
      } else {
        impostaMessaggio({ testo: esito.errore, errore: true });
      }
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <SafeAreaView style={stili.schermata}>
      <ScrollView contentContainerStyle={stili.contenuto} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={stili.titolo}>Invita utenti</Text>
        {inviti && (
          <View style={stili.scheda}>
            <Text style={stili.etichetta}>Email del destinatario</Text>
            <TextInput
              accessibilityLabel="Email del destinatario"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              editable={!invio}
              keyboardType="email-address"
              onChangeText={impostaEmail}
              onSubmitEditing={invia}
              style={stili.input}
              value={email}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: invio, disabled: invio || caricamento }}
              disabled={invio || caricamento}
              onPress={invia}
              style={[stili.pulsante, (invio || caricamento) && stili.disabilitato]}>
              <Text style={stili.testoPulsante}>{invio ? 'Invio in corso…' : 'Invia invito'}</Text>
            </Pressable>
          </View>
        )}
        {messaggio && (
          <Text
            accessibilityRole={messaggio.errore ? 'alert' : undefined}
            accessibilityLiveRegion="polite"
            style={messaggio.errore ? stili.errore : stili.etichetta}>
            {messaggio.testo}
          </Text>
        )}
        <Text accessibilityRole="header" style={stili.sottotitolo}>Inviti inviati</Text>
        {caricamento && <Text accessibilityLiveRegion="polite" style={stili.dettaglio}>Caricamento…</Text>}
        {erroreElenco && (
          <View style={stili.scheda}>
            <Text accessibilityRole="alert" style={stili.errore}>{erroreElenco}</Text>
            <Pressable accessibilityRole="button" onPress={ricarica} style={stili.riprova}>
              <Text style={stili.testoLink}>Riprova</Text>
            </Pressable>
          </View>
        )}
        {!caricamento && inviti?.length === 0 && <Text style={stili.dettaglio}>Nessun invito inviato.</Text>}
        {inviti?.map((invito) => (
          <View key={invito.id} style={stili.scheda}>
            <Text style={stili.etichetta}>{invito.email}</Text>
            <Text style={stili.dettaglio}>{etichette[invito.stato] ?? invito.stato}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  contenuto: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, gap: 16 },
  titolo: { color: '#2E323B', fontSize: 24, fontWeight: '800' },
  sottotitolo: { color: '#2E323B', fontSize: 18, fontWeight: '700' },
  scheda: { backgroundColor: '#FFFFFF', borderColor: '#DCE1E8', borderWidth: 1, borderRadius: 14, gap: 8, padding: 16 },
  etichetta: { color: '#2E323B', fontWeight: '600' },
  dettaglio: { color: '#5A6270' },
  input: { borderWidth: 1, borderColor: '#DCE1E8', borderRadius: 12, padding: 12, minHeight: 48, color: '#2E323B' },
  pulsante: { minHeight: 48, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1F5F99', borderRadius: 12 },
  disabilitato: { opacity: 0.6 },
  testoPulsante: { color: '#FFFFFF', fontWeight: '700' },
  riprova: { minHeight: 44, justifyContent: 'center' },
  testoLink: { color: '#1F5F99', textDecorationLine: 'underline', fontWeight: '700' },
  errore: { color: '#B3261E' },
});
