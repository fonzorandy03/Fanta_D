// Dettaglio del punteggio di una scheda (FD-RF-08, mockup FD-MU-16): come sono
// stati assegnati i punti di una partita, dopo la pubblicazione della giornata.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Intestazione, RiquadroAvviso } from '@/components/ui';
import {
  ConsultazionePunteggiControl,
  type EsitoDettaglio,
} from '@/punteggi/control/ConsultazionePunteggiControl';
import type { DettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';
import {
  descrizionePronostico,
  formattaPuntiConSegno,
  formattaPuntiDettaglio,
  MESSAGGI_DETTAGLIO,
  motivoCalciatore,
  notaRegolamento,
  segnoDeiPunti,
  sottotitoloDettaglio,
} from '@/punteggi/validazione/dettaglioPunteggio';
import { stili } from '@/schede/boundary/selezionePartite.stili';

import { stiliDettaglio } from './dettaglioPunteggio.stili';

export default function DettaglioPunteggioBoundary({ idScheda }: { idScheda: string }) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoDettaglio>();
  const [tentativo, impostaTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;
    void ConsultazionePunteggiControl.consultaDettaglio(idScheda).then((nuovoEsito) => {
      if (attivo) impostaEsito(nuovoEsito);
    });
    return () => {
      attivo = false;
    };
  }, [idScheda, tentativo]);

  function riprova() {
    impostaEsito(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  const pronto = esito?.stato === 'pronto' ? esito : undefined;

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo="Dettaglio punteggio"
        sottotitolo={
          pronto &&
          sottotitoloDettaglio(pronto.squadraCasa, pronto.squadraOspite, pronto.numeroGiornata)
        }
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento del dettaglio" style={stili.attesa} />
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
        <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
          <Totale totale={pronto.totale} />
          {pronto.compilata && pronto.pronostico ? (
            <>
              <Text accessibilityRole="header" style={stiliDettaglio.etichetta}>Bonus e malus</Text>
              <Righe dettaglio={pronto} pronostico={pronto.pronostico} />
              <Text style={stiliDettaglio.nota}>
                {notaRegolamento(pronto.regolamento.bonusGol, pronto.regolamento.malusAmmonizione)}
              </Text>
            </>
          ) : (
            <RiquadroAvviso tono="errore" testo={MESSAGGI_DETTAGLIO.nonCompilata} />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Totale({ totale }: { totale: number }) {
  const valore = formattaPuntiDettaglio(totale);

  return (
    <View
      accessible
      accessibilityLabel={`Totale scheda: ${valore} punti`}
      style={stiliDettaglio.totale}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={stiliDettaglio.arco}
      />
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={stiliDettaglio.stella}>
        ✦
      </Text>
      <Text style={stiliDettaglio.testoTotale}>Totale scheda</Text>
      <Text style={stiliDettaglio.valoreTotale}>{valore}</Text>
    </View>
  );
}

type PropRighe = {
  dettaglio: DettaglioPunteggio;
  pronostico: { golCasa: number; golOspite: number };
};

function Righe({ dettaglio, pronostico }: PropRighe) {
  const righe = [
    {
      chiave: 'pronostico',
      titolo: 'Pronostico risultato esatto',
      motivo: descrizionePronostico(
        dettaglio.squadraCasa,
        dettaglio.squadraOspite,
        pronostico,
        { golCasa: dettaglio.golCasa, golOspite: dettaglio.golOspite },
      ),
      punti: dettaglio.puntiPronostico,
    },
    ...dettaglio.calciatori.map((calciatore) => ({
      chiave: `calciatore-${calciatore.id}`,
      titolo: `${calciatore.nome} ${calciatore.cognome} · ${calciatore.squadra}`,
      motivo: motivoCalciatore(calciatore.gol, calciatore.ammonizioni),
      punti: calciatore.punti,
    })),
  ];

  return (
    <View style={stiliDettaglio.elenco}>
      {righe.map((riga, indice) => (
        <RigaPunti key={riga.chiave} {...riga} ultima={indice === righe.length - 1} />
      ))}
    </View>
  );
}

function RigaPunti({
  titolo,
  motivo,
  punti,
  ultima,
}: {
  titolo: string;
  motivo: string;
  punti: number;
  ultima: boolean;
}) {
  const testoPunti = formattaPuntiConSegno(punti);

  return (
    <View
      accessible
      accessibilityLabel={`${titolo}, ${motivo}, ${testoPunti} punti`}
      style={[stiliDettaglio.riga, !ultima && stiliDettaglio.rigaSeparata]}>
      <View style={stiliDettaglio.titoli}>
        <Text style={stiliDettaglio.titoloRiga}>{titolo}</Text>
        <Text style={stiliDettaglio.motivo}>{motivo}</Text>
      </View>
      <Text style={[stiliDettaglio.punti, stiliDettaglio[segnoDeiPunti(punti)]]}>{testoPunti}</Text>
    </View>
  );
}
