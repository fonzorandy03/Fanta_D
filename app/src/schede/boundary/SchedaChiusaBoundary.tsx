// Scheda non più modificabile perché la giornata è iniziata (mockup FD-MU-15).
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Rosa, Scheda } from '@/schede/dao/schedaDao';
import { CALCIATORI_DA_SCHIERARE, MESSAGGI } from '@/schede/validazione/scheda';

import { Intestazione, RosaSquadra, Stemma } from './componentiScheda';
import { stiliSchede } from './schede.stili';
import { stili } from './selezionePartite.stili';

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
          <Text style={stiliSchede.lucchetto}>🔒</Text>
          <Text style={stiliSchede.titoloChiusura}>La scheda è chiusa</Text>
        </View>

        <View accessibilityRole="alert" style={stiliSchede.riquadroErrore}>
          <Text style={stiliSchede.testoRiquadroErrore}>{MESSAGGI.nonModificabile}</Text>
          {!scheda.salvataAlmenoUnaVolta && (
            <Text style={stiliSchede.testoRiquadroErrore}>{MESSAGGI.maiSalvata}</Text>
          )}
        </View>

        <View style={stiliSchede.scheda}>
          <View style={stili.rigaSezione}>
            <Text style={stili.sezione}>RISULTATO ESATTO</Text>
            {scheda.golCasa === null && (
              <View style={[stiliSchede.etichetta, stiliSchede.mancante]}>
                <Text style={[stiliSchede.testoEtichetta, stiliSchede.testoMancante]}>
                  Non inserito
                </Text>
              </View>
            )}
          </View>
          <View style={stiliSchede.risultato}>
            <Gol squadra={squadraCasa} gol={scheda.golCasa} />
            <Gol squadra={squadraOspite} gol={scheda.golOspite} ospite />
          </View>
        </View>

        <View style={stili.rigaSezione}>
          <Text style={stili.sezione}>CALCIATORI SCHIERATI</Text>
          <Text style={stili.contatore}>
            {schierati.length}/{CALCIATORI_DA_SCHIERARE}
          </Text>
        </View>
        {[squadraCasa, squadraOspite].map((rosa) => (
          <RosaSquadra key={rosa.id} rosa={rosa} scelti={schierati} bonusGol={scheda.bonusGol} />
        ))}

        <Pressable accessibilityRole="button" onPress={onTorna} style={stili.pulsante}>
          <Text style={stili.testoPulsante}>Torna alle schede</Text>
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
