import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ConfermaRimozioneBoundary } from '@/leghe/boundary/ConfermaRimozioneBoundary';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { GestionePartecipantiControl } from '@/leghe/control/GestionePartecipantiControl';
import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import type { RichiestaPartecipazione } from '@/leghe/dao/invitoDao';
import type { PartecipanteLega } from '@/leghe/dao/partecipazioneDao';

export default function ElencoPartecipantiBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return (
    <LegheBoundary titolo="Partecipanti" idLega={idLega}>
      {([lega]) => lega?.presidente
        ? (
          <>
            <ElencoPartecipanti key={`partecipanti-${lega.id}`} idLega={lega.id} />
            <RichiestePartecipazione key={`richieste-${lega.id}`} idLega={lega.id} />
          </>
        )
        : <ThemedText>Solo il Presidente della lega può gestire le richieste.</ThemedText>}
    </LegheBoundary>
  );
}

function ElencoPartecipanti({ idLega }: { idLega: string }) {
  const tema = useTheme();
  const [partecipanti, impostaPartecipanti] = useState<PartecipanteLega[]>();
  const [errore, impostaErrore] = useState<string>();
  const [erroreRimozione, impostaErroreRimozione] = useState<string>();
  const [selezionato, impostaSelezionato] = useState<PartecipanteLega>();
  const [inCaricamento, impostaInCaricamento] = useState(false);
  const [inRimozione, impostaInRimozione] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const richiestaInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void GestionePartecipantiControl.elencoPartecipanti(idLega).then((esito) => {
      if (!attivo) return;
      if (esito.ok) {
        impostaPartecipanti(esito.dati);
        impostaErrore(undefined);
      } else {
        impostaPartecipanti(undefined);
        impostaErrore(esito.errore);
      }
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  async function preparaRimozione(partecipante: PartecipanteLega) {
    if (richiestaInCorso.current) return;
    richiestaInCorso.current = true;
    impostaInCaricamento(true);
    impostaErroreRimozione(undefined);
    try {
      const esito = await GestionePartecipantiControl.verificaRimozionePartecipante(idLega, partecipante.id);
      if (!esito.ok) {
        impostaErroreRimozione(esito.errore);
      } else if (esito.dati) {
        impostaSelezionato(partecipante);
      } else {
        impostaPartecipanti((correnti) => correnti?.filter((riga) => riga.id !== partecipante.id));
        impostaErroreRimozione('Il partecipante non è più disponibile per la rimozione.');
      }
    } finally {
      richiestaInCorso.current = false;
      impostaInCaricamento(false);
    }
  }

  async function confermaRimozione() {
    if (!selezionato || richiestaInCorso.current) return;
    richiestaInCorso.current = true;
    impostaInRimozione(true);
    impostaErroreRimozione(undefined);
    try {
      const esito = await GestionePartecipantiControl.rimuoviPartecipante(idLega, selezionato.id);
      if (esito.ok) {
        impostaPartecipanti((correnti) => correnti?.filter((riga) => riga.id !== selezionato.id));
        impostaSelezionato(undefined);
      } else {
        impostaErroreRimozione(esito.errore);
      }
    } finally {
      richiestaInCorso.current = false;
      impostaInRimozione(false);
    }
  }

  return (
    <View style={stili.sezione}>
      <ThemedText accessibilityRole="header" type="smallBold">Partecipanti</ThemedText>
      {errore ? (
        <>
          <ThemedText accessibilityRole="alert">{errore}</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => {
            impostaErrore(undefined);
            impostaTentativo((valore) => valore + 1);
          }}>
            <ThemedText type="linkPrimary">Riprova</ThemedText>
          </Pressable>
        </>
      ) : !partecipanti ? (
        <ActivityIndicator accessibilityLabel="Caricamento partecipanti" />
      ) : partecipanti.length === 0 ? (
        <ThemedText>Nessun partecipante nella lega.</ThemedText>
      ) : partecipanti.map((partecipante) => (
        <View key={partecipante.id} style={stili.riga}>
          <ThemedText>{partecipante.nomeUtente}</ThemedText>
          {partecipante.ruolo === 'presidente' ? (
            <ThemedText accessibilityLabel="Ruolo: Presidente">Presidente</ThemedText>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Rimuovi ${partecipante.nomeUtente}`}
              disabled={inCaricamento || inRimozione}
              onPress={() => void preparaRimozione(partecipante)}
              style={stili.pulsanteRimuovi}
              testID={`partecipanti-rimuovi-${partecipante.id}`}>
              <ThemedText type="link" style={{ color: tema.danger }}>Rimuovi</ThemedText>
            </Pressable>
          )}
        </View>
      ))}
      {!selezionato && erroreRimozione && <ThemedText accessibilityRole="alert">{erroreRimozione}</ThemedText>}
      <ConfermaRimozioneBoundary
        partecipante={selezionato}
        conferma={() => void confermaRimozione()}
        annulla={() => {
          if (richiestaInCorso.current) return;
          impostaSelezionato(undefined);
          impostaErroreRimozione(undefined);
        }}
        errore={erroreRimozione}
        caricamento={inRimozione}
      />
    </View>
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
  pulsanteRimuovi: { minHeight: 44, paddingHorizontal: Spacing.two, justifyContent: 'center' },
});
