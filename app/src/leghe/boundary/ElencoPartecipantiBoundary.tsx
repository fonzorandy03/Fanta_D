import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  EtichettaSezione,
  inizialeDi,
  MessaggioErrore,
  Pillola,
  PulsantePrincipale,
  PulsanteSecondario,
} from '@/components/ui';
import { Tipografia } from '@/constants/theme';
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
    <LegheBoundary
      titolo="Partecipanti"
      idLega={idLega}
      onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      {([lega]) => lega?.presidente
        ? (
          <>
            <ElencoPartecipanti key={`partecipanti-${lega.id}`} idLega={lega.id} />
            <RichiestePartecipazione key={`richieste-${lega.id}`} idLega={lega.id} />
          </>
        )
        : <Avviso testo="Solo il Presidente della lega può gestire le richieste." />}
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
      <EtichettaSezione testo="Partecipanti" />
      {errore ? (
        <>
          <MessaggioErrore testo={errore} />
          <PulsanteSecondario
            etichetta="Riprova"
            tono="blu"
            onPress={() => {
              impostaErrore(undefined);
              impostaTentativo((valore) => valore + 1);
            }}
          />
        </>
      ) : !partecipanti ? (
        <ActivityIndicator accessibilityLabel="Caricamento partecipanti" />
      ) : partecipanti.length === 0 ? (
        <Avviso testo="Nessun partecipante nella lega." />
      ) : (
        <Elenco>
          {partecipanti.map((partecipante, indice) => (
            <Riga key={partecipante.id} prima={indice === 0}>
              <Avatar
                testo={inizialeDi(partecipante.nomeUtente)}
                tono={partecipante.ruolo === 'presidente' ? 'blu' : 'grigio'}
              />
              <View style={stili.nomi}>
                <Text numberOfLines={1} style={[stili.nome, { color: tema.testoForte }]}>
                  {partecipante.nomeUtente}
                </Text>
              </View>
              {partecipante.ruolo === 'presidente' ? (
                <Pillola testo="Presidente" tono="arancione" accessibilityLabel="Ruolo: Presidente" />
              ) : (
                <PulsanteSecondario
                  compatto
                  tono="pericolo"
                  etichetta="Rimuovi"
                  accessibilityLabel={`Rimuovi ${partecipante.nomeUtente}`}
                  disabilitato={inCaricamento || inRimozione}
                  onPress={() => void preparaRimozione(partecipante)}
                  testID={`partecipanti-rimuovi-${partecipante.id}`}
                />
              )}
            </Riga>
          ))}
        </Elenco>
      )}
      {!selezionato && erroreRimozione && <MessaggioErrore testo={erroreRimozione} />}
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
  const tema = useTheme();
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
      <EtichettaSezione testo="Richieste di partecipazione" />
      {erroreCaricamento ? (
        <>
          <MessaggioErrore testo={erroreCaricamento} />
          <PulsanteSecondario
            etichetta="Riprova"
            tono="blu"
            onPress={() => {
              impostaErroreCaricamento(undefined);
              impostaTentativo((valore) => valore + 1);
            }}
          />
        </>
      ) : !richieste ? (
        <ActivityIndicator accessibilityLabel="Caricamento richieste" />
      ) : richieste.length === 0 ? (
        <Avviso testo="Nessuna richiesta in attesa." />
      ) : (
        <Elenco>
          {richieste.map((richiesta, indice) => (
            <Riga key={richiesta.id} prima={indice === 0}>
              <Avatar testo={inizialeDi(richiesta.nomeUtente)} />
              <View style={stili.nomi}>
                <Text numberOfLines={1} style={[stili.nome, { color: tema.testoForte }]}>
                  {richiesta.nomeUtente}
                </Text>
              </View>
              {inCorso === richiesta.id && <ActivityIndicator accessibilityLabel="Decisione in corso" />}
              <View style={stili.azioni}>
                <PulsanteSecondario
                  compatto
                  tono="pericolo"
                  etichetta="Rifiuta"
                  accessibilityLabel={`Rifiuta ${richiesta.nomeUtente}`}
                  disabilitato={inCorso !== undefined}
                  onPress={() => void decidi(richiesta.id, false)}
                />
                <PulsantePrincipale
                  compatto
                  etichetta="Accetta"
                  accessibilityLabel={`Accetta ${richiesta.nomeUtente}`}
                  disabilitato={inCorso !== undefined}
                  onPress={() => void decidi(richiesta.id, true)}
                />
              </View>
            </Riga>
          ))}
        </Elenco>
      )}
      {erroreDecisione && <MessaggioErrore testo={erroreDecisione} />}
    </View>
  );
}

function Avviso({ testo }: { testo: string }) {
  const tema = useTheme();
  return <Text style={{ color: tema.testoDebole }}>{testo}</Text>;
}

function Elenco({ children }: { children: React.ReactNode }) {
  const tema = useTheme();
  return (
    <View style={[stili.elenco, { backgroundColor: tema.superficie, borderColor: tema.bordo }]}>
      {children}
    </View>
  );
}

function Riga({ prima, children }: { prima: boolean; children: React.ReactNode }) {
  const tema = useTheme();
  return (
    <View style={[stili.riga, !prima && { borderTopWidth: 1, borderTopColor: tema.bordo }]}>
      {children}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 12 },
  elenco: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  nomi: { flex: 1, minWidth: 0 },
  nome: { ...Tipografia.corpo, fontWeight: '600' },
  azioni: { flexDirection: 'row', gap: 6 },
});
