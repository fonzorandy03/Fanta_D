import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import type { RichiestaPartecipazione } from '@/leghe/dao/invitoDao';

export default function ElencoPartecipantiBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return (
    <LegheBoundary titolo="Partecipanti" idLega={idLega}>
      {([lega]) => lega?.presidente
        ? <RichiestePartecipazione key={lega.id} idLega={lega.id} />
        : <ThemedText>Solo il Presidente della lega può gestire le richieste.</ThemedText>}
    </LegheBoundary>
  );
}

function RichiestePartecipazione({ idLega }: { idLega: string }) {
  const [richieste, impostaRichieste] = useState<RichiestaPartecipazione[]>();
  const [erroreCaricamento, impostaErroreCaricamento] = useState<string>();
  const [erroreDecisione, impostaErroreDecisione] = useState<string>();
  const [tentativo, impostaTentativo] = useState(0);
  const [inCorso, impostaInCorso] = useState<string>();
  const decisioneInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void GestioneInvitoControl.elencoRichieste(idLega).then((esito) => {
      if (!attivo) return;
      if (esito.ok) impostaRichieste(esito.dati);
      else impostaErroreCaricamento(esito.errore);
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  async function decidi(idInvito: string, accetta: boolean) {
    if (decisioneInCorso.current) return;
    decisioneInCorso.current = true;
    impostaInCorso(idInvito);
    impostaErroreDecisione(undefined);
    try {
      const esito = accetta
        ? await GestioneInvitoControl.accettaRichiesta(idInvito)
        : await GestioneInvitoControl.rifiutaRichiesta(idInvito);
      if (esito.ok) {
        impostaRichieste((correnti) => correnti?.filter((richiesta) => richiesta.id !== idInvito));
      } else {
        impostaErroreDecisione(esito.errore);
      }
    } finally {
      decisioneInCorso.current = false;
      impostaInCorso(undefined);
    }
  }

  return (
    <View style={stili.sezione}>
      <ThemedText accessibilityRole="header" type="smallBold">Richieste di partecipazione</ThemedText>
      {erroreCaricamento ? (
        <>
          <ThemedText accessibilityRole="alert">{erroreCaricamento}</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => {
            impostaErroreCaricamento(undefined);
            impostaTentativo((valore) => valore + 1);
          }}>
            <ThemedText type="linkPrimary">Riprova</ThemedText>
          </Pressable>
        </>
      ) : !richieste ? (
        <ActivityIndicator accessibilityLabel="Caricamento richieste" />
      ) : richieste.length === 0 ? (
        <ThemedText>Nessuna richiesta in attesa.</ThemedText>
      ) : richieste.map((richiesta) => (
        <View key={richiesta.id} style={stili.riga}>
          <ThemedText>{richiesta.nomeUtente}</ThemedText>
          {inCorso === richiesta.id && <ActivityIndicator accessibilityLabel="Decisione in corso" />}
          <View style={stili.azioni}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Accetta ${richiesta.nomeUtente}`}
              disabled={inCorso !== undefined} onPress={() => void decidi(richiesta.id, true)}
              style={stili.pulsante}>
              <ThemedText type="linkPrimary">Accetta</ThemedText>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Rifiuta ${richiesta.nomeUtente}`}
              disabled={inCorso !== undefined} onPress={() => void decidi(richiesta.id, false)}
              style={stili.pulsante}>
              <ThemedText type="link">Rifiuta</ThemedText>
            </Pressable>
          </View>
        </View>
      ))}
      {erroreDecisione && <ThemedText accessibilityRole="alert">{erroreDecisione}</ThemedText>}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: Spacing.three },
  riga: { gap: Spacing.two, paddingVertical: Spacing.two },
  azioni: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  pulsante: { minHeight: 44, paddingHorizontal: Spacing.two, justifyContent: 'center' },
});
