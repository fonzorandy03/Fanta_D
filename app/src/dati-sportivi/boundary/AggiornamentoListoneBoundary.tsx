// Aggiornamento del listone dei calciatori (US_FD_28, FD-RF-28), riservato
// all'Amministratore di Sistema (route del gruppo (admin)). Il RAD non ha un
// mockup per FD-RF-28: la schermata usa i componenti condivisi delle altre.
// Il campo è a più righe, quindi non è CampoTesto (alto 50): ne riprende lo stile.
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  FoglioConferma,
  MessaggioErrore,
  PulsantePrincipale,
  RiquadroInfo,
  Schermata,
} from '@/components/ui';
import { Raggi, Tipografia } from '@/constants/theme';
import { AggiornamentoListoneControl } from '@/dati-sportivi/control/AggiornamentoListoneControl';
import type { RigaListone } from '@/dati-sportivi/validazione/listone';
import { useTheme } from '@/hooks/use-theme';

const ETICHETTA_CAMPO = 'Listone ufficiale';

export default function AggiornamentoListoneBoundary() {
  const router = useRouter();
  const tema = useTheme();
  const [testo, impostaTesto] = useState('');
  const [erroreRiga, impostaErroreRiga] = useState<string>();
  const [daConfermare, impostaDaConfermare] = useState<RigaListone[]>();
  const [errore, impostaErrore] = useState<string>();
  const [conferma, impostaConferma] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  function controlla() {
    impostaConferma(undefined);
    impostaErrore(undefined);
    const esito = AggiornamentoListoneControl.prepara(testo);
    if (!esito.ok) {
      impostaErroreRiga(esito.errore);
      return;
    }
    impostaErroreRiga(undefined);
    impostaDaConfermare(esito.righe);
  }

  async function aggiorna() {
    if (!daConfermare || invioInCorso.current) return;

    invioInCorso.current = true;
    impostaInvio(true);
    impostaErrore(undefined);
    try {
      const esito = await AggiornamentoListoneControl.aggiorna(daConfermare);
      if (esito.ok) {
        impostaDaConfermare(undefined);
        impostaConferma(esito.conferma);
      } else if (esito.erroreRiga) {
        impostaDaConfermare(undefined);
        impostaErroreRiga(esito.erroreRiga);
      } else {
        impostaErrore(esito.errore);
      }
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  function annulla() {
    if (invioInCorso.current) return;
    impostaDaConfermare(undefined);
    impostaErrore(undefined);
  }

  const numero = daConfermare?.length ?? 0;

  return (
    <Schermata
      soprattitolo="Amministrazione"
      titolo="Listone calciatori"
      onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      piede={
        <PulsantePrincipale
          etichetta="Aggiorna listone"
          onPress={controlla}
          disabilitato={invio}
          testID="listone-aggiorna"
        />
      }>
      <RiquadroInfo>
        Incolla il listone ufficiale, un calciatore per riga: nome;cognome;ruolo;squadra. I
        calciatori nuovi vengono aggiunti, quelli già presenti con lo stesso nome e cognome
        vengono aggiornati. Nessun calciatore viene eliminato.
      </RiquadroInfo>

      <View style={stili.campo}>
        <Text style={[stili.etichetta, { color: tema.testoForte }]}>{ETICHETTA_CAMPO}</Text>
        <TextInput
          accessibilityLabel={ETICHETTA_CAMPO}
          accessibilityHint={erroreRiga}
          testID="listone-campo"
          multiline
          textAlignVertical="top"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={'Mario;Rossi;attaccante;Virtus Valle\nLuca;Bianchi;portiere;Sporting Gargano'}
          placeholderTextColor={tema.testoDebole}
          editable={!invio}
          value={testo}
          onChangeText={(nuovo) => {
            impostaTesto(nuovo);
            impostaErroreRiga(undefined);
            impostaConferma(undefined);
          }}
          style={[
            stili.casella,
            {
              color: tema.testoForte,
              backgroundColor: tema.superficie,
              borderColor: erroreRiga ? tema.danger : tema.bordo,
            },
          ]}
        />
        {erroreRiga && <MessaggioErrore testo={erroreRiga} />}
      </View>

      {conferma && <RiquadroInfo testID="listone-riepilogo">{conferma}</RiquadroInfo>}

      <FoglioConferma
        visibile={daConfermare !== undefined}
        titolo="Aggiornare il listone?"
        testo={`Il listone contiene ${numero} ${numero === 1 ? 'calciatore' : 'calciatori'}. I nuovi saranno aggiunti e quelli già presenti aggiornati.`}
        etichettaConferma={errore ? 'Riprova' : 'Aggiorna'}
        onConferma={aggiorna}
        onAnnulla={annulla}
        caricamento={invio}
        errore={errore}
      />
    </Schermata>
  );
}

const stili = StyleSheet.create({
  campo: { gap: 6 },
  etichetta: Tipografia.piccoloForte,
  casella: {
    minHeight: 220,
    borderWidth: 1.5,
    borderRadius: Raggi.medio,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});
