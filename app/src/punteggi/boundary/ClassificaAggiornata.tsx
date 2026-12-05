// Classifica di lega aggiornata dopo la pubblicazione dei punteggi
// (UC-FD-07, passo 8; FD-RF-10). L'ordine è quello del database: punti
// totali decrescenti, a pari punti stessa posizione.
import { Text, View } from 'react-native';

import type { Pubblicazione, RigaClassifica } from '@/punteggi/dao/calcoloDao';
import { formattaPunti, formattaVariazione } from '@/punteggi/validazione/calcoloGiornata';
import { stili } from '@/schede/boundary/selezionePartite.stili';

import { stiliCalcolo } from './calcoloGiornata.stili';

export function ClassificaAggiornata({ pubblicazione }: { pubblicazione: Pubblicazione }) {
  return (
    <>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.conferma}>
        Punteggi della giornata {pubblicazione.numero} pubblicati: la classifica è aggiornata.
      </Text>
      <Text accessibilityRole="header" style={stili.sezione}>
        CLASSIFICA DI LEGA
      </Text>
      <View style={stili.elenco}>
        {pubblicazione.classifica.map((riga, indice) => (
          <Riga
            key={riga.partecipante}
            riga={riga}
            numero={pubblicazione.numero}
            prima={indice === 0}
          />
        ))}
      </View>
    </>
  );
}

function Riga({ riga, numero, prima }: { riga: RigaClassifica; numero: number; prima: boolean }) {
  const partecipante = [riga.partecipante, riga.nomeSquadra].filter(Boolean).join(' · ');
  const totale = formattaPunti(riga.puntiTotali);
  const giornata = `${formattaVariazione(riga.puntiGiornata)} nella giornata ${numero}`;

  return (
    <View
      accessible
      accessibilityLabel={`${riga.posizione}°, ${partecipante}, ${totale} punti, ${giornata}`}
      style={[stiliCalcolo.scheda, !prima && stili.rigaSeparata]}>
      <Text style={stiliCalcolo.posizione}>{riga.posizione}°</Text>
      <View style={stili.titoli}>
        <Text style={stili.squadre}>{partecipante}</Text>
        <Text style={stili.testoSecondario}>{giornata}</Text>
      </View>
      <Text style={stiliCalcolo.totale}>{totale}</Text>
    </View>
  );
}
