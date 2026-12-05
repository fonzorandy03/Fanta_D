// Riepilogo dei punteggi calcolati, scheda per scheda (UC-FD-07, passo 6),
// con il comando "Pubblica" (passo 7).
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import type { Riepilogo, SchedaCalcolata } from '@/punteggi/dao/calcoloDao';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';
import { stili } from '@/schede/boundary/selezionePartite.stili';

import { stiliCalcolo } from './calcoloGiornata.stili';

type PropPubblicazione = {
  invio: boolean;
  // errore della pubblicazione (8.a): "Pubblica" resta attivo per riprovare
  errore?: string;
  onPubblica: () => void;
};

type PropRiepilogo = { riepilogo: Riepilogo; pubblicazione: PropPubblicazione };

export function RiepilogoPunteggi({ riepilogo, pubblicazione }: PropRiepilogo) {
  return (
    <>
      <Text accessibilityRole="header" style={stili.sezione}>
        PUNTEGGI DELLA GIORNATA {riepilogo.numero}
      </Text>
      <View style={stili.elenco}>
        {riepilogo.schede.map((scheda, indice) => (
          <RigaPunteggio key={scheda.id} scheda={scheda} prima={indice === 0} />
        ))}
      </View>
      <Pubblicazione {...pubblicazione} />
    </>
  );
}

function RigaPunteggio({ scheda, prima }: { scheda: SchedaCalcolata; prima: boolean }) {
  const partecipante = [scheda.partecipante, scheda.nomeSquadra].filter(Boolean).join(' · ');
  const partita = `${scheda.squadraCasa} – ${scheda.squadraOspite}`;
  const risultato = `Risultato ${scheda.golCasa}–${scheda.golOspite}`;
  const pronostico = scheda.pronostico
    ? `pronostico ${scheda.pronostico.golCasa}–${scheda.pronostico.golOspite}`
    : 'scheda non compilata';
  const parti = `Pronostico ${formattaPunti(scheda.puntiPronostico)} · calciatori ${formattaPunti(scheda.puntiCalciatori)}`;
  const totale = formattaPunti(scheda.totale);

  return (
    <View
      accessible
      accessibilityLabel={`${partecipante}, ${partita}, ${risultato}, ${pronostico}, ${parti}, totale ${totale}`}
      style={[stiliCalcolo.scheda, !prima && stili.rigaSeparata]}>
      <View style={stili.titoli}>
        <Text style={stili.squadre}>{partecipante}</Text>
        <Text style={stili.testoSecondario}>{partita}</Text>
        <Text style={stili.testoSecondario}>
          {risultato} · {pronostico}
        </Text>
        <Text style={stili.testoSecondario}>{parti}</Text>
      </View>
      <Text style={stiliCalcolo.totale}>{totale}</Text>
    </View>
  );
}

function Pubblicazione({ invio, errore, onPubblica }: PropPubblicazione) {
  return (
    <View style={stiliCalcolo.pubblicazione}>
      <Text style={stiliCalcolo.nota}>
        Con la pubblicazione i punteggi diventano visibili a tutti, la classifica si aggiorna e
        la giornata non si può più ricalcolare.
      </Text>
      {errore && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.errore}>
          {errore}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pubblica"
        aria-busy={invio}
        aria-disabled={invio}
        disabled={invio}
        onPress={onPubblica}
        style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
        {invio ? (
          <ActivityIndicator color={stili.testoPulsante.color} />
        ) : (
          <Text style={stili.testoPulsante}>Pubblica</Text>
        )}
      </Pressable>
    </View>
  );
}
