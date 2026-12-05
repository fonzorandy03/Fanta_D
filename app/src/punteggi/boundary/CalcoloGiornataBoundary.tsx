import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CalcoloGiornataControl,
  type EsitoElencoGiornate,
} from '@/punteggi/control/CalcoloGiornataControl';
import type { GiornataDaCalcolare, Pubblicazione, Riepilogo } from '@/punteggi/dao/calcoloDao';
import { MESSAGGI } from '@/punteggi/validazione/calcoloGiornata';
import { Intestazione } from '@/schede/boundary/componentiScheda';
import { stili } from '@/schede/boundary/selezionePartite.stili';

import { stiliCalcolo } from './calcoloGiornata.stili';
import { ClassificaAggiornata } from './ClassificaAggiornata';
import { RiepilogoPunteggi } from './RiepilogoPunteggi';

export default function CalcoloGiornataBoundary({ idLega }: { idLega: string }) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoElencoGiornate>();
  const [scelta, impostaScelta] = useState<string>();
  const [riepilogo, impostaRiepilogo] = useState<Riepilogo>();
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const [pubblicazione, impostaPubblicazione] = useState<Pubblicazione>();
  const [errorePubblicazione, impostaErrorePubblicazione] = useState<string>();
  const [pubblicando, impostaPubblicando] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const invioInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void CalcoloGiornataControl.elencaGiornateDaCalcolare(idLega).then((nuovoEsito) => {
      if (attivo) impostaEsito(nuovoEsito);
    });
    return () => {
      attivo = false;
    };
  }, [idLega, tentativo]);

  function riprova() {
    impostaEsito(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  function scegli(idGiornata: string) {
    impostaScelta(idGiornata);
    impostaRiepilogo(undefined);
    impostaErrore(undefined);
    impostaPubblicazione(undefined);
    impostaErrorePubblicazione(undefined);
  }

  // Dopo un calcolo o una pubblicazione, riusciti o no, lo stato delle
  // giornate può essere cambiato. Dice se la giornata è ancora in elenco.
  async function aggiornaElenco(idGiornata: string): Promise<boolean> {
    const aggiornato = await CalcoloGiornataControl.elencaGiornateDaCalcolare(idLega);
    if (aggiornato.stato !== 'pronto') return true;

    impostaEsito(aggiornato);
    return aggiornato.giornate.some((g) => g.id === idGiornata);
  }

  async function calcola() {
    if (invioInCorso.current) return;

    invioInCorso.current = true;
    impostaInvio(true);
    impostaErrore(undefined);
    impostaRiepilogo(undefined);
    impostaPubblicazione(undefined);
    impostaErrorePubblicazione(undefined);
    try {
      const risultato = await CalcoloGiornataControl.calcolaGiornata(scelta);
      if (risultato.ok) impostaRiepilogo(risultato.riepilogo);
      else impostaErrore(risultato.errore);

      if (scelta && !(await aggiornaElenco(scelta))) impostaScelta(undefined);
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  // UC-FD-07, passi 7 e 8: pubblica i punteggi del riepilogo mostrato
  async function pubblica() {
    if (invioInCorso.current || !riepilogo) return;

    invioInCorso.current = true;
    impostaPubblicando(true);
    impostaErrorePubblicazione(undefined);
    try {
      const { idGiornata } = riepilogo;
      const risultato = await CalcoloGiornataControl.pubblicaGiornata(idGiornata);
      const ancoraDaPubblicare = await aggiornaElenco(idGiornata);

      if (risultato.ok) {
        impostaPubblicazione(risultato.pubblicazione);
        impostaRiepilogo(undefined);
        impostaScelta(undefined);
      } else if (!ancoraDaPubblicare) {
        // la risposta si è persa ma la giornata risulta pubblicata, oppure
        // l'ha pubblicata qualcun altro: non c'è niente da riprovare
        impostaRiepilogo(undefined);
        impostaScelta(undefined);
        impostaErrore(MESSAGGI.giaPubblicata);
      } else {
        impostaErrorePubblicazione(risultato.errore);
      }
    } finally {
      invioInCorso.current = false;
      impostaPubblicando(false);
    }
  }

  const pronto = esito?.stato === 'pronto' ? esito : undefined;
  const giornataScelta = pronto?.giornate.find((g) => g.id === scelta);
  const occupato = invio || pubblicando;

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo="Calcolo giornata"
        sottotitolo={pronto?.lega}
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento delle giornate" style={stili.attesa} />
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

      {pronto && (
        <>
          <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
            {pubblicazione && <ClassificaAggiornata pubblicazione={pubblicazione} />}

            {pronto.giornate.length === 0 && (
              <>
                {errore && <Text accessibilityRole="alert" style={stili.errore}>{errore}</Text>}
                <Text style={stili.testo}>{MESSAGGI.nessunaDaCalcolare}</Text>
              </>
            )}

            {pronto.giornate.length > 0 && (
              <>
                <Text style={stili.sezione}>GIORNATE CONCLUSE</Text>
                <View accessibilityRole="radiogroup" style={stili.elenco}>
                  {pronto.giornate.map((giornata, indice) => (
                    <RigaGiornata
                      key={giornata.id}
                      giornata={giornata}
                      prima={indice === 0}
                      scelta={giornata.id === scelta}
                      bloccata={occupato}
                      onPress={() => scegli(giornata.id)}
                    />
                  ))}
                </View>
                {giornataScelta?.calcolata && !riepilogo && (
                  <Text style={stili.testo}>
                    Questa giornata è già stata calcolata e non è ancora pubblicata: calcolandola
                    di nuovo i punteggi vengono aggiornati. Per pubblicarla calcolala e controlla
                    il riepilogo.
                  </Text>
                )}
                {riepilogo && (
                  <RiepilogoPunteggi
                    riepilogo={riepilogo}
                    pubblicazione={{
                      invio: pubblicando,
                      errore: errorePubblicazione,
                      onPubblica: pubblica,
                    }}
                  />
                )}
              </>
            )}
          </ScrollView>

          {pronto.giornate.length > 0 && (
            <View style={stili.piede}>
              {errore && (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.errore}>
                  {errore}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Calcola giornata"
                aria-busy={invio}
                aria-disabled={occupato}
                disabled={occupato}
                onPress={calcola}
                style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
                {invio ? (
                  <ActivityIndicator color={stili.testoPulsante.color} />
                ) : (
                  <Text style={stili.testoPulsante}>Calcola giornata</Text>
                )}
              </Pressable>
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

type PropRiga = {
  giornata: GiornataDaCalcolare;
  prima: boolean;
  scelta: boolean;
  bloccata: boolean;
  onPress: () => void;
};

function RigaGiornata({ giornata, prima, scelta, bloccata, onPress }: PropRiga) {
  const stato = !giornata.statisticheDisponibili
    ? 'voti non disponibili'
    : giornata.calcolata
      ? 'già calcolata'
      : 'da calcolare';

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`Giornata ${giornata.numero}, ${stato}`}
      aria-checked={scelta}
      aria-disabled={bloccata}
      disabled={bloccata}
      onPress={onPress}
      style={[stili.riga, !prima && stili.rigaSeparata]}>
      <View style={[stiliCalcolo.pallino, scelta && stiliCalcolo.pallinoScelto]}>
        {scelta && <View style={stiliCalcolo.centro} />}
      </View>
      <View style={stili.titoli}>
        <Text style={stili.squadre}>Giornata {giornata.numero}</Text>
        <Text style={stili.testoSecondario}>{stato}</Text>
        {giornata.partiteSenzaStatistiche.map((partita) => (
          <Text key={partita} style={stiliCalcolo.mancanti}>Mancano i voti di {partita}</Text>
        ))}
      </View>
    </Pressable>
  );
}
