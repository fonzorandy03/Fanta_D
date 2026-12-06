// Classifica di lega (FD-RF-07, mockup FD-MU-19): la graduatoria dei
// partecipanti in base ai punteggi pubblicati. Il Presidente vede anche il
// comando di modifica manuale dei punti (UC-FD-08): la matita apre il form,
// e dopo il salvataggio la classifica mostra i nuovi punti e una conferma.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ConsultazioneClassificaControl,
  type EsitoClassifica,
} from '@/punteggi/control/ConsultazioneClassificaControl';
import type { ClassificaDiLega, RigaConsultata } from '@/punteggi/dao/classificaDao';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';
import {
  MESSAGGI_CLASSIFICA,
  nomeInClassifica,
  sottotitoloClassifica,
} from '@/punteggi/validazione/classifica';
import { Intestazione, RiquadroInfo } from '@/components/ui';
import { stili } from '@/schede/boundary/schede.stili';

import { FoglioModificaPunti } from './FoglioModificaPunti';
import { stiliClassifica } from './classificaDiLega.stili';

type Prop = {
  idLega: string;
  // Di norma la matita del Presidente apre il form di modifica dei punti;
  // chi vuole può passare una funzione propria al suo posto.
  onModificaPunti?: (riga: RigaConsultata) => void;
};

export default function ClassificaDiLegaBoundary({ idLega, onModificaPunti }: Prop) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoClassifica>();
  const [aggiornando, impostaAggiornando] = useState(false);
  const [erroreAggiornamento, impostaErroreAggiornamento] = useState<string>();
  const [tentativo, impostaTentativo] = useState(0);
  const [daModificare, impostaDaModificare] = useState<RigaConsultata>();
  const [conferma, impostaConferma] = useState<string>();

  useEffect(() => {
    let attivo = true;
    void ConsultazioneClassificaControl.consultaClassifica(idLega).then((nuovoEsito) => {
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

  // tirando giù la lista: se il server non risponde restano i dati di prima
  async function aggiorna() {
    impostaAggiornando(true);
    impostaErroreAggiornamento(undefined);
    impostaConferma(undefined);
    try {
      const nuovoEsito = await ConsultazioneClassificaControl.consultaClassifica(idLega);
      if (nuovoEsito.stato === 'non_disponibile') impostaErroreAggiornamento(nuovoEsito.messaggio);
      else impostaEsito(nuovoEsito);
    } finally {
      impostaAggiornando(false);
    }
  }

  const pronta = esito?.stato === 'pronta' ? esito : undefined;

  // passi 5-6: i punti sono salvati, si mostra la classifica già riordinata
  function modificaSalvata(classifica: ClassificaDiLega, messaggio: string) {
    impostaEsito({ stato: 'pronta', ...classifica });
    impostaConferma(messaggio);
    impostaDaModificare(undefined);
  }

  function apriModifica(riga: RigaConsultata) {
    impostaConferma(undefined);
    impostaDaModificare(riga);
  }

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo="Classifica"
        sottotitolo={pronta ? sottotitoloClassifica(pronta.lega, pronta.ultimaGiornata) : undefined}
        onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento della classifica" style={stili.attesa} />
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

      {pronta && (
        <ScrollView
          testID="classifica"
          style={stili.schermata}
          contentContainerStyle={stili.contenuto}
          refreshControl={<RefreshControl refreshing={aggiornando} onRefresh={aggiorna} />}>
          {erroreAggiornamento && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.errore}>
              {erroreAggiornamento}
            </Text>
          )}

          {conferma && (
            <View accessibilityLiveRegion="polite" testID="classifica-conferma">
              <RiquadroInfo>{conferma}</RiquadroInfo>
            </View>
          )}

          <Text accessibilityRole="header" style={stiliClassifica.etichetta}>
            Classifica di lega
          </Text>

          {pronta.ultimaGiornata === null && (
            <Text style={stili.testo}>{MESSAGGI_CLASSIFICA.nessunaPubblicata}</Text>
          )}

          <View style={[stili.elenco, stiliClassifica.tabella]}>
            <View style={stiliClassifica.testata}>
              <Text style={stili.sezione}>POS. · FANTA-ALLENATORE</Text>
              <Text style={stili.sezione}>PUNTI</Text>
            </View>
            {pronta.righe.map((riga) => (
              <Riga
                key={riga.partecipante}
                riga={riga}
                presidente={pronta.presidente}
                onModificaPunti={onModificaPunti ?? apriModifica}
              />
            ))}
          </View>

          {pronta.presidente && (
            <View style={stiliClassifica.nota}>
              <Text style={stiliClassifica.testoNota}>✎</Text>
              <Text style={stiliClassifica.testoNota}>{MESSAGGI_CLASSIFICA.notaPresidente}</Text>
            </View>
          )}
        </ScrollView>
      )}

      {daModificare && (
        <FoglioModificaPunti
          key={daModificare.utenteId}
          idLega={idLega}
          riga={daModificare}
          onSalvata={modificaSalvata}
          onAnnulla={() => impostaDaModificare(undefined)}
        />
      )}
    </SafeAreaView>
  );
}

type PropRiga = {
  riga: RigaConsultata;
  presidente: boolean;
  onModificaPunti?: (riga: RigaConsultata) => void;
};

function Riga({ riga, presidente, onModificaPunti }: PropRiga) {
  const nome = nomeInClassifica(riga.partecipante, riga.sonoIo);
  const punti = formattaPunti(riga.puntiTotali);
  const descrizione = [nome, riga.nomeSquadra].filter(Boolean).join(', ');

  return (
    <View style={[stiliClassifica.riga, stili.rigaSeparata, riga.sonoIo && stiliClassifica.rigaMia]}>
      <View
        accessible
        accessibilityLabel={`${riga.posizione}°, ${descrizione}, ${punti} punti`}
        style={stiliClassifica.dati}>
        <Posizione numero={riga.posizione} />
        <View style={stili.titoli}>
          <Text style={stili.squadre}>{nome}</Text>
          {riga.nomeSquadra && <Text style={stili.testoSecondario}>{riga.nomeSquadra}</Text>}
        </View>
        <Text style={stiliClassifica.punti}>{punti}</Text>
      </View>
      {presidente && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Modifica i punti di ${riga.partecipante}`}
          aria-disabled={!onModificaPunti}
          disabled={!onModificaPunti}
          onPress={() => onModificaPunti?.(riga)}
          style={[stiliClassifica.matita, !onModificaPunti && stiliClassifica.matitaSpenta]}>
          <Text style={stiliClassifica.simboloMatita}>✎</Text>
        </Pressable>
      )}
    </View>
  );
}

// 1° in un cerchio arancione pieno, 2° e 3° in un cerchio chiaro, poi solo il numero
function Posizione({ numero }: { numero: number }) {
  return (
    <View
      style={[
        stiliClassifica.posizione,
        numero === 1 && stiliClassifica.primo,
        (numero === 2 || numero === 3) && stiliClassifica.podio,
      ]}>
      <Text style={[stiliClassifica.numero, numero === 1 && stiliClassifica.numeroPrimo]}>
        {numero}
      </Text>
    </View>
  );
}
