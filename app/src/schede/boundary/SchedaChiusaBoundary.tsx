// Scheda non più modificabile perché la giornata è iniziata (mockup FD-MU-15).
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icona, Intestazione, Pillola, RiquadroAvviso } from '@/components/ui';
import { Colors } from '@/constants/theme';
import type { Rosa, Scheda } from '@/schede/dao/schedaDao';
import { CALCIATORI_DA_SCHIERARE, MESSAGGI } from '@/schede/validazione/scheda';

import { RosaSquadra, Stemma } from './componentiScheda';
import { stili, stiliSchede } from './schede.stili';

export default function SchedaChiusaBoundary({
  scheda,
  onTorna,
}: {
  scheda: Scheda;
  onTorna: () => void;
}) {
  const { squadraCasa, squadraOspite } = scheda;
  const schierati = [...squadraCasa.calciatori, ...squadraOspite.calciatori]
    .filter((c) => c.schierato)
    .map((c) => c.id);

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo={`${squadraCasa.nome} – ${squadraOspite.nome}`}
        sottotitolo="Scheda partita"
        onIndietro={onTorna}
      />

      <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
        <View style={stiliSchede.chiusura}>
          <View style={stiliSchede.lucchetto}>
            <Icona nome="lucchetto" colore={Colors.light.testoDebole} dimensione={26} />
          </View>
          <Text accessibilityRole="header" style={stiliSchede.titoloChiusura}>La scheda è chiusa</Text>
          <Text style={stiliSchede.testoChiusura}>{MESSAGGI.nonModificabile}</Text>
        </View>

        {!scheda.salvataAlmenoUnaVolta && <RiquadroAvviso tono="errore" testo={MESSAGGI.maiSalvata} />}

        <View style={stiliSchede.scheda}>
          <View style={stili.rigaSezione}>
            <Text style={stili.sezione}>RISULTATO ESATTO</Text>
            {scheda.golCasa === null && <Pillola testo="Non inserito" tono="rosso" />}
          </View>
          <View style={stiliSchede.risultato}>
            <Gol squadra={squadraCasa} gol={scheda.golCasa} />
            <Text style={stiliSchede.trattino}>–</Text>
            <Gol squadra={squadraOspite} gol={scheda.golOspite} ospite />
          </View>
        </View>

        <View style={stili.rigaSezione}>
          <Text style={stili.sezione}>CALCIATORI SCHIERATI</Text>
          <Pillola
            testo={`${schierati.length}/${CALCIATORI_DA_SCHIERARE}`}
            tono={schierati.length === CALCIATORI_DA_SCHIERARE ? 'blu' : 'rosso'}
          />
        </View>
        {[squadraCasa, squadraOspite].map((rosa) => (
          <RosaSquadra key={rosa.id} rosa={rosa} scelti={schierati} bonusGol={scheda.bonusGol} />
        ))}

        <Pressable accessibilityRole="button" onPress={onTorna} style={stili.pulsanteContorno}>
          <Text style={stili.testoPulsanteContorno}>Torna alle schede</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Gol({ squadra, gol, ospite }: { squadra: Rosa; gol: number | null; ospite?: boolean }) {
  return (
    <View style={stiliSchede.squadra}>
      <Stemma nome={squadra.nome} ospite={ospite} />
      <Text style={stiliSchede.nomeSquadra}>{squadra.nome}</Text>
      <View
        accessible
        accessibilityLabel={`Gol ${squadra.nome}: ${gol ?? 'non inseriti'}`}
        style={[stiliSchede.gol, stiliSchede.golBloccato]}>
        <Text style={stiliSchede.valoreGol}>{gol ?? '–'}</Text>
      </View>
    </View>
  );
}
