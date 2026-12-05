import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import type { Profilo } from '@/account/dao/profiloDao';

import { stili } from './formLogin.stili';

export default function ProfiloBoundary() {
  const inCorso = useRef(false);
  const [operazione, impostaOperazione] = useState<'salva' | 'esci'>();
  const [profilo, impostaProfilo] = useState<Profilo>();
  const [nomeUtente, impostaNome] = useState('');
  const [email, impostaEmail] = useState('');
  const [password, impostaPassword] = useState('');
  const [conferma, impostaConferma] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const [caricamento, impostaCaricamento] = useState(true);
  const [errore, impostaErrore] = useState<string>();
  const [avviso, impostaAvviso] = useState<string>();

  useEffect(() => {
    let attivo = true;
    void GestioneProfiloControl.caricaProfilo().then((esito) => {
      if (!attivo) return;
      if (esito.ok) {
        impostaProfilo(esito.dati);
        impostaNome(esito.dati.nomeUtente);
        impostaEmail(esito.dati.email);
      } else {
        impostaErrore(esito.errore);
      }
      impostaCaricamento(false);
    });
    return () => { attivo = false; };
  }, [tentativo]);

  function ricarica() {
    impostaErrore(undefined);
    impostaAvviso(undefined);
    impostaCaricamento(true);
    impostaTentativo((numero) => numero + 1);
  }

  async function salva() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaOperazione('salva');
    impostaConferma(false);
    impostaErrore(undefined);
    impostaAvviso(undefined);

    try {
      const esito = await GestioneProfiloControl.salvaProfilo({ nomeUtente, email, password }, profilo?.id);
      if (esito.dati) {
        impostaProfilo(esito.dati);
        impostaNome(esito.dati.nomeUtente);
        impostaEmail(esito.dati.email);
        impostaPassword('');
      }
      if (esito.ok) {
        impostaAvviso('Profilo salvato');
      } else {
        impostaErrore(esito.errore);
        if (esito.ricarica) {
          impostaProfilo(undefined);
          impostaPassword('');
          impostaAvviso('Ricarica il profilo per verificare quali dati sono stati salvati.');
        } else if (esito.parziale) {
          impostaAvviso('Il nome utente è stato salvato. Controlla gli altri dati prima di riprovare.');
        }
      }
    } finally {
      inCorso.current = false;
      impostaOperazione(undefined);
    }
  }

  async function esci() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaOperazione('esci');
    impostaErrore(undefined);
    impostaAvviso(undefined);

    try {
      const esito = await AutenticazioneControl.esci();
      if (!esito.ok) impostaErrore(esito.errore);
    } finally {
      inCorso.current = false;
      impostaOperazione(undefined);
    }
  }

  const occupato = operazione !== undefined || conferma;
  const campi = [
    { nome: 'Nome utente', valore: nomeUtente, aggiorna: impostaNome, autocomplete: 'username' },
    { nome: 'Email', valore: email, aggiorna: impostaEmail, autocomplete: 'email' },
    { nome: 'Nuova password (facoltativa)', valore: password, aggiorna: impostaPassword, autocomplete: 'new-password' },
  ] as const;

  return (
    <SafeAreaView style={stili.schermata}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[stili.contenuto, stiliProfilo.contenuto]}>
        <Text accessibilityRole="header" style={stili.titolo}>Profilo</Text>
        {caricamento && <Text accessibilityLiveRegion="polite">Caricamento del profilo…</Text>}

        {profilo && !caricamento && campi.map((campo) => (
          <View key={campo.nome} style={stili.campo}>
            <Text style={stili.etichetta}>{campo.nome}</Text>
            <TextInput
              accessibilityLabel={campo.nome}
              autoComplete={campo.autocomplete}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!occupato}
              keyboardType={campo.autocomplete === 'email' ? 'email-address' : 'default'}
              secureTextEntry={campo.autocomplete === 'new-password'}
              style={stili.input}
              value={campo.valore}
              onChangeText={campo.aggiorna}
            />
          </View>
        ))}
        {profilo?.emailInAttesa && (
          <Text accessibilityLiveRegion="polite" style={stili.sottotitolo}>
            Email in attesa di conferma: {profilo.emailInAttesa}
          </Text>
        )}
        {errore && <Text accessibilityRole="alert" style={stili.testoErrore}>{errore}</Text>}
        {avviso && <Text accessibilityLiveRegion="polite" style={stili.sottotitolo}>{avviso}</Text>}

        {profilo && !caricamento && !conferma && (
          <Pressable
            accessibilityRole="button"
            disabled={occupato}
            onPress={() => impostaConferma(true)}
            style={stili.pulsante}>
            <Text style={stili.testoPulsante}>{operazione === 'salva' ? 'Salvataggio…' : 'Salva modifiche'}</Text>
          </Pressable>
        )}
        {conferma && (
          <View style={stili.modulo}>
            <Text style={stili.etichetta}>Confermi le modifiche al profilo?</Text>
            <Pressable accessibilityRole="button" onPress={salva} style={stili.pulsante}>
              <Text style={stili.testoPulsante}>Conferma modifiche</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => impostaConferma(false)} style={stiliProfilo.secondario}>
              <Text style={stili.link}>Annulla</Text>
            </Pressable>
          </View>
        )}
        {!profilo && !caricamento && (
          <Pressable accessibilityRole="button" disabled={occupato} onPress={ricarica} style={stiliProfilo.secondario}>
            <Text style={stili.link}>Ricarica profilo</Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: operazione === 'esci', disabled: occupato }}
          disabled={occupato}
          onPress={esci}
          style={stiliProfilo.secondario}>
          <Text style={stili.link}>{operazione === 'esci' ? 'Uscita in corso…' : 'Logout'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const stiliProfilo = StyleSheet.create({
  contenuto: {
    gap: 16,
    paddingTop: Platform.OS === 'web' ? 84 : 16,
  },
  secondario: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
