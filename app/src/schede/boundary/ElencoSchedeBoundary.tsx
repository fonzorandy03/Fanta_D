import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompilazioneSchedaControl, type EsitoElenco } from '@/schede/control/CompilazioneSchedaControl';
import type { GiornataDiSchede, SchedaInElenco, StatoScheda } from '@/schede/dao/schedaDao';
import { MESSAGGI } from '@/schede/validazione/scheda';

import { Intestazione } from './componentiScheda';
import { formattaDataOra, formattaMomentoEsteso } from './formattazionePartita';
import { stiliSchede } from './schede.stili';
import { stili } from './selezionePartite.stili';

const ETICHETTE: Record<StatoScheda, { testo: string; sfondo: object; colore: object }> = {
  da_compilare: {
    testo: 'Da compilare',
    sfondo: stiliSchede.daCompilare,
    colore: stiliSchede.testoDaCompilare,
  },
  salvata: { testo: 'Salvata', sfondo: stiliSchede.salvata, colore: stiliSchede.testoSalvata },
  chiusa: { testo: 'Chiusa', sfondo: stiliSchede.chiusa, colore: stiliSchede.testoChiusa },
};

export default function ElencoSchedeBoundary({ idLega }: { idLega: string }) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoElenco>();
  const [precedenteAperta, impostaPrecedenteAperta] = useState<number>();

  const carica = useCallback(() => {
    let attivo = true;
    void CompilazioneSchedaControl.caricaElenco(idLega).then((nuovoEsito) => {
      if (attivo) impostaEsito(nuovoEsito);
    });
    return () => {
      attivo = false;
    };
  }, [idLega]);

  // si ricarica ogni volta che si torna sulla schermata, per gli stati aggiornati
  useFocusEffect(carica);

  function riprova() {
    impostaEsito(undefined);
    carica();
  }

  function apri(idScheda: string) {
    router.push({ pathname: '/scheda/[id]', params: { id: idScheda } });
  }

  const pronto = esito?.stato === 'pronto' ? esito : undefined;
  const [corrente, ...precedenti] = pronto?.giornate ?? [];

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo="Schede"
        sottotitolo={
          pronto && (corrente ? `${pronto.lega} · Giornata ${corrente.numero}` : pronto.lega)
        }
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento delle schede" style={stili.attesa} />
      )}

      {esito && esito.stato !== 'pronto' && (
        <View style={stili.contenuto}>
          <Text accessibilityRole="alert" style={stili.testo}>{esito.messaggio}</Text>
          {esito.stato === 'non_disponibile' && (
            <Pressable accessibilityRole="button" onPress={riprova} style={stili.pulsante}>
              <Text style={stili.testoPulsante}>Riprova</Text>
            </Pressable>
          )}
        </View>
      )}

      {pronto && !corrente && (
        <View style={stili.contenuto}>
          <Text style={stili.testo}>{MESSAGGI.nessunaScheda}</Text>
        </View>
      )}

      {corrente && (
        <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
          <View style={stiliSchede.avviso}>
            <Text style={stiliSchede.testoAvviso}>
              {corrente.schede.every((s) => s.stato === 'chiusa')
                ? 'La giornata è iniziata: le schede non sono più modificabili.'
                : `Per ogni partita pronostica il risultato esatto e schiera 5 calciatori. Tutte le schede si chiudono all’inizio della giornata: ${formattaMomentoEsteso(corrente.inizio)}.`}
            </Text>
          </View>

          <Text style={stili.sezione}>PARTITE DELLA GIORNATA</Text>
          <Partite giornata={corrente} onApri={apri} />

          {precedenti.length > 0 && <Text style={stili.sezione}>GIORNATE PRECEDENTI</Text>}
          {precedenti.map((giornata) => {
            const aperta = precedenteAperta === giornata.numero;
            return (
              <View key={giornata.numero} style={{ gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Giornata ${giornata.numero}`}
                  aria-expanded={aperta}
                  onPress={() => impostaPrecedenteAperta(aperta ? undefined : giornata.numero)}
                  style={[stili.elenco, stili.riga]}>
                  <View style={stili.titoli}>
                    <Text style={stili.squadre}>Giornata {giornata.numero}</Text>
                    <Text style={stili.testoSecondario}>
                      {giornata.schede.length} {giornata.schede.length === 1 ? 'scheda' : 'schede'}
                    </Text>
                  </View>
                  <Text style={stiliSchede.freccia}>{aperta ? '⌄' : '›'}</Text>
                </Pressable>
                {aperta && <Partite giornata={giornata} onApri={apri} />}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Partite({
  giornata,
  onApri,
}: {
  giornata: GiornataDiSchede;
  onApri: (idScheda: string) => void;
}) {
  return (
    <View style={stili.elenco}>
      {giornata.schede.map((scheda, indice) => (
        <RigaScheda
          key={scheda.id}
          scheda={scheda}
          prima={indice === 0}
          onPress={() => onApri(scheda.id)}
        />
      ))}
    </View>
  );
}

function RigaScheda({
  scheda,
  prima,
  onPress,
}: {
  scheda: SchedaInElenco;
  prima: boolean;
  onPress: () => void;
}) {
  const squadre = `${scheda.squadraCasa} – ${scheda.squadraOspite}`;
  const etichetta = ETICHETTE[scheda.stato];
  const pronostico =
    scheda.golCasa === null ? undefined : `pronostico ${scheda.golCasa}–${scheda.golOspite}`;
  const dettagli = [formattaDataOra(scheda.dataOra), pronostico].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${squadre}, ${dettagli}, ${etichetta.testo}`}
      onPress={onPress}
      style={[stili.riga, !prima && stili.rigaSeparata]}>
      <View style={stili.titoli}>
        <Text style={stili.squadre}>{squadre}</Text>
        <Text style={stili.testoSecondario}>{dettagli}</Text>
      </View>
      <View style={[stiliSchede.etichetta, etichetta.sfondo]}>
        <Text style={[stiliSchede.testoEtichetta, etichetta.colore]}>{etichetta.testo}</Text>
      </View>
    </Pressable>
  );
}
