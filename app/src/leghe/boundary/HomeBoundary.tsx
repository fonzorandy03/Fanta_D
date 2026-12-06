// Home (mockup FD-MU-6, card US_FD_33 e US_FD_34): intestazione con la
// prossima partita in casa della squadra del cuore e la posizione in
// classifica, risultato della giornata, accesso rapido, ultimi incontri della
// lega e "Le mie leghe". Ogni sezione si carica e si riprova da sola.
// La prossima partita e la tessera "In casa" vengono dal calendario delle
// partite casalinghe (card US_FD_09), che si apre dalla tessera.
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import { ThemedText } from '@/components/themed-text';
import { MessaggioErrore } from '@/components/ui';
import { useCalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import { useLegaCorrente } from '@/hooks/use-lega-corrente';
import { useTheme } from '@/hooks/use-theme';
import { ListaLeghe } from '@/leghe/boundary/ListaLeghe';
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';
import { DashboardHomeControl } from '@/leghe/control/DashboardHomeControl';
import { scegliLegaAttiva } from '@/leghe/validazione/legaAttiva';

import { stiliHome as stili } from './home.stili';
import { IntestazioneHome } from './IntestazioneHome';
import { AccessoRapido, RisultatoDellaGiornata, UltimiIncontri } from './SezioniHome';

// Le schermate della barra restano montate quando si cambia scheda: i dati si
// leggono di nuovo ogni volta che la Home torna in primo piano.
export default function HomeBoundary() {
  return useIsFocused() ? <Home /> : null;
}

/**
 * Una lettura che riparte quando cambia la chiave o con riprova(); senza
 * funzione (null) non legge. Finché il risultato non è quello della chiave
 * corrente, esito è undefined (caricamento).
 */
function useLettura<T>(carica: (() => Promise<T>) | null, chiave: string) {
  const [tentativo, impostaTentativo] = useState(0);
  const [letto, impostaLetto] = useState<{ chiave: string; esito: T }>();
  const corrente = `${chiave}#${tentativo}`;

  useEffect(() => {
    if (!carica) return;
    let attivo = true;
    void carica().then((esito) => {
      if (attivo) impostaLetto({ chiave: corrente, esito });
    });
    return () => { attivo = false; };
    // carica dipende solo dalla chiave: la lettura riparte con chiave e tentativo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corrente]);

  return {
    esito: carica && letto?.chiave === corrente ? letto.esito : undefined,
    riprova: () => impostaTentativo((valore) => valore + 1),
  };
}

function Home() {
  const tema = useTheme();
  const { idLega: idCorrente } = useLegaCorrente();

  const profilo = useLettura(() => GestioneProfiloControl.caricaProfilo(), 'profilo');
  const leghe = useLettura(() => ConsultazioneLegaControl.consultaMieLeghe(), 'leghe');
  // squadra del cuore e prossime partite in casa (US_FD_09)
  const calendario = useCalendarioCasalingo();

  // la sessione la garantisce AccessoRoutes: senza, l'elenco è vuoto
  const elenco = leghe.esito?.ok ? leghe.esito.dati ?? [] : undefined;
  const attiva = elenco ? scegliLegaAttiva(elenco, idCorrente) : null;
  const elencoAttiva = attiva ? elenco?.find((lega) => lega.id === attiva.id) : undefined;

  const posizione = useLettura(attiva ? () => DashboardHomeControl.caricaPosizione(attiva.id) : null, attiva?.id ?? '');
  const giornate = useLettura(attiva ? () => DashboardHomeControl.caricaGiornate(attiva.id) : null, attiva?.id ?? '');

  // senza lega attiva (o finché le leghe non sono lette) la posizione è "–"
  const posizioneIntestazione = !elenco ? (leghe.esito ? null : undefined) : attiva ? posizione.esito : null;
  const giornateSezione = attiva ? giornate.esito : null;

  function contenuto() {
    if (!leghe.esito) return <ActivityIndicator accessibilityLabel="Caricamento leghe" />;
    if (!leghe.esito.ok) {
      return (
        <View style={stili.sezione}>
          <MessaggioErrore testo={leghe.esito.errore} />
          <Pressable accessibilityRole="button" onPress={leghe.riprova}>
            <ThemedText type="link">Riprova</ThemedText>
          </Pressable>
        </View>
      );
    }
    const lista = elenco ?? [];
    return (
      <>
        {lista.length > 0 && (
          <>
            <RisultatoDellaGiornata giornate={giornateSezione} girone={elencoAttiva?.girone} onRiprova={giornate.riprova} />
            <AccessoRapido
              legaAttiva={attiva !== null}
              giornataInCorso={giornate.esito?.stato === 'pronta' ? giornate.esito.dati.giornataInCorso : null}
              calendario={calendario}
            />
            {attiva && <UltimiIncontri giornate={giornateSezione} onRiprova={giornate.riprova} />}
          </>
        )}
        <View style={stili.leghe}>
          <ListaLeghe leghe={lista} titolo="Le mie leghe" />
        </View>
      </>
    );
  }

  return (
    <View style={[stili.schermata, { backgroundColor: tema.sfondo }]}>
      <ScrollView style={stili.schermata} testID="home">
        <IntestazioneHome
          nomeUtente={profilo.esito?.ok ? profilo.esito.dati.nomeUtente : undefined}
          calendario={calendario}
          posizione={posizioneIntestazione}
          onRiprova={calendario.riprova}
        />
        <View style={stili.contenuto}>{contenuto()}</View>
      </ScrollView>
    </View>
  );
}
