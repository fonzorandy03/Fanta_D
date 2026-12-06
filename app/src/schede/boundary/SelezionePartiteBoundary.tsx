import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icona, Intestazione, MessaggioErrore, Pillola, RiquadroInfo } from '@/components/ui';
import { Colors } from '@/constants/theme';

import {
  ConfigurazioneGiornataControl,
  type EsitoCaricamento,
} from '@/schede/control/ConfigurazioneGiornataControl';
import type { Partita } from '@/schede/dao/giornataDao';
import { MESSAGGI } from '@/schede/validazione/selezionePartite';

import { formattaDataOra, siglaSquadra } from './formattazionePartita';
import { stili } from './schede.stili';

type Messaggio = { tipo: 'errore' | 'conferma'; testo: string };

export default function SelezionePartiteBoundary({ idLega }: { idLega: string }) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoCaricamento>();
  const [scelte, impostaScelte] = useState<number[]>([]);
  const [messaggio, impostaMessaggio] = useState<Messaggio>();
  const [invio, impostaInvio] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const invioInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void ConfigurazioneGiornataControl.caricaPartite(idLega).then((nuovoEsito) => {
      if (!attivo) return;
      // le partite già salvate si ripresentano selezionate (UC-FD-03, 1.c)
      if (nuovoEsito.stato === 'pronta') {
        impostaScelte(nuovoEsito.giornata.partite.filter((p) => p.selezionata).map((p) => p.id));
      }
      impostaEsito(nuovoEsito);
    });
    return () => {
      attivo = false;
    };
  }, [idLega, tentativo]);

  function riprova() {
    impostaEsito(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  function cambiaScelta(idPartita: number) {
    impostaMessaggio(undefined);
    impostaScelte((correnti) =>
      correnti.includes(idPartita)
        ? correnti.filter((id) => id !== idPartita)
        : [...correnti, idPartita],
    );
  }

  async function salva(numeroGiornata: number) {
    if (invioInCorso.current) return;

    invioInCorso.current = true;
    impostaInvio(true);
    impostaMessaggio(undefined);
    try {
      const risultato = await ConfigurazioneGiornataControl.salva(idLega, numeroGiornata, scelte);
      impostaMessaggio(
        risultato.ok
          ? { tipo: 'conferma', testo: MESSAGGI.salvataggioRiuscito }
          : { tipo: 'errore', testo: risultato.errore },
      );
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  const giornata = esito?.stato === 'pronta' ? esito.giornata : undefined;

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo="Partite di giornata"
        sottotitolo={giornata && `${giornata.girone} · Giornata ${giornata.numeroGiornata}`}
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento delle partite" style={stili.attesa} />
      )}

      {esito && esito.stato !== 'pronta' && (
        <View style={stili.contenuto}>
          <Text accessibilityRole="alert" style={stili.testo}>{esito.messaggio}</Text>
          {esito.stato === 'non_disponibile' && (
            <Pressable accessibilityRole="button" onPress={riprova} style={stili.pulsante}>
              <Text style={stili.testoPulsante}>Riprova</Text>
            </Pressable>
          )}
        </View>
      )}

      {giornata && (
        <>
          <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
            <Text style={stili.testo}>
              Seleziona le partite di Serie D che la lega seguirà. Il sistema creerà le schede per
              ogni Fanta-Allenatore.
            </Text>
            <View style={stili.rigaSezione}>
              <Text style={stili.sezione}>PARTITE DI SERIE D</Text>
              <View accessibilityLiveRegion="polite">
                <Pillola
                  testo={`${scelte.length} ${scelte.length === 1 ? 'selezionata' : 'selezionate'}`}
                  tono="arancione"
                />
              </View>
            </View>
            <View style={stili.elenco}>
              {giornata.partite.map((partita, indice) => (
                <RigaPartita
                  key={partita.id}
                  partita={partita}
                  prima={indice === 0}
                  scelta={scelte.includes(partita.id)}
                  bloccata={invio}
                  onPress={() => cambiaScelta(partita.id)}
                />
              ))}
            </View>
          </ScrollView>

          <View style={stili.piede}>
            {messaggio && (
              <View accessibilityLiveRegion="polite">
                {messaggio.tipo === 'errore' ? (
                  <MessaggioErrore testo={messaggio.testo} />
                ) : (
                  <RiquadroInfo>{messaggio.testo}</RiquadroInfo>
                )}
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Salva"
              aria-busy={invio}
              aria-disabled={invio}
              disabled={invio}
              onPress={() => salva(giornata.numeroGiornata)}
              style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
              {invio ? (
                <ActivityIndicator color={stili.testoPulsante.color} />
              ) : (
                <Text style={stili.testoPulsante}>Salva</Text>
              )}
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

type PropRiga = {
  partita: Partita;
  prima: boolean;
  scelta: boolean;
  bloccata: boolean;
  onPress: () => void;
};

function RigaPartita({ partita, prima, scelta, bloccata, onPress }: PropRiga) {
  const squadre = `${partita.squadraCasa} – ${partita.squadraOspite}`;
  const quando = formattaDataOra(partita.dataOra);

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${squadre}, ${quando}`}
      aria-checked={scelta}
      aria-disabled={bloccata}
      disabled={bloccata}
      onPress={onPress}
      style={[stili.riga, !prima && stili.rigaSeparata]}>
      <View style={stili.stemmi}>
        <View style={[stili.stemma, stili.stemmaCasa, stili.stemmaRiga]}>
          <Text style={[stili.sigla, stili.siglaRiga]}>{siglaSquadra(partita.squadraCasa)}</Text>
        </View>
        <View style={[stili.stemma, stili.stemmaRiga, stili.stemmaRigaOspite]}>
          <Text style={[stili.sigla, stili.siglaRiga, stili.siglaRigaOspite]}>
            {siglaSquadra(partita.squadraOspite)}
          </Text>
        </View>
      </View>
      <View style={stili.titoli}>
        <Text style={stili.squadre}>{squadre}</Text>
        <Text style={stili.testoSecondario}>{quando}</Text>
      </View>
      <View style={[stili.casella, scelta && stili.casellaScelta]}>
        {scelta && <Icona nome="spunta" colore={Colors.light.textOnAction} dimensione={14} />}
      </View>
    </Pressable>
  );
}
