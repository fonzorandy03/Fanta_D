// Riepilogo dei punteggi calcolati, scheda per scheda (UC-FD-07, passo 6).
import { Pressable, Text, View } from 'react-native';

import type { Riepilogo, SchedaCalcolata } from '@/punteggi/dao/calcoloDao';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';
import { stili } from '@/schede/boundary/selezionePartite.stili';

import { stiliCalcolo } from './calcoloGiornata.stili';

export function RiepilogoPunteggi({ riepilogo }: { riepilogo: Riepilogo }) {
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
      <Pubblicazione />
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

// Qui la card US_FD_10 attiva "Pubblica" (UC-FD-07, passi 7 e 8): serve
// l'id della giornata del riepilogo e un metodo nel Control.
function Pubblicazione() {
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pubblica"
        aria-disabled
        disabled
        style={[stili.pulsante, stiliCalcolo.pulsanteSpento]}>
        <Text style={stili.testoPulsante}>Pubblica</Text>
      </Pressable>
      <Text style={stiliCalcolo.nota}>
        La pubblicazione non è ancora disponibile: per ora i punteggi li vedi solo tu.
      </Text>
    </View>
  );
}
