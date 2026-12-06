// Parti comuni alle schermate delle schede.
import { Pressable, Text, View } from 'react-native';

import { Icona } from '@/components/ui';
import { Colors } from '@/constants/theme';
import type { Calciatore, Rosa, Ruolo } from '@/schede/dao/schedaDao';

import { formattaBonusGol, siglaSquadra } from './formattazionePartita';
import { stili, stiliSchede } from './schede.stili';
import { stili as stiliComuni } from './selezionePartite.stili';

const RUOLI: { ruolo: Ruolo; titolo: string }[] = [
  { ruolo: 'portiere', titolo: 'Portieri' },
  { ruolo: 'difensore', titolo: 'Difensori' },
  { ruolo: 'centrocampista', titolo: 'Centrocampisti' },
  { ruolo: 'attaccante', titolo: 'Attaccanti' },
];

type PropIntestazione = { titolo: string; sottotitolo?: string; onIndietro: () => void };

// Intestazione usata da calcolo e classifica, che hanno ancora l'aspetto
// precedente; le schermate delle schede usano quella di components/ui.
export function Intestazione({ titolo, sottotitolo, onIndietro }: PropIntestazione) {
  return (
    <View style={stiliComuni.intestazione}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Indietro"
        onPress={onIndietro}
        style={stiliComuni.indietro}>
        <Text style={stiliComuni.freccia}>‹</Text>
      </Pressable>
      <View style={stiliComuni.titoli}>
        <Text accessibilityRole="header" style={stiliComuni.titolo}>{titolo}</Text>
        {sottotitolo && <Text style={stiliComuni.sottotitolo}>{sottotitolo}</Text>}
      </View>
    </View>
  );
}

export function Stemma({ nome, ospite }: { nome: string; ospite?: boolean }) {
  return (
    <View
      style={[stili.stemma, ospite ? stiliSchede.stemmaOspite : stili.stemmaCasa]}>
      <Text style={[stili.sigla, ospite && stiliSchede.siglaOspite]}>{siglaSquadra(nome)}</Text>
    </View>
  );
}

type PropRosa = {
  rosa: Rosa;
  scelti: number[];
  bonusGol: number;
  // senza onCambia la rosa è in sola lettura
  onCambia?: (idCalciatore: number) => void;
};

export function RosaSquadra({ rosa, scelti, bonusGol, onCambia }: PropRosa) {
  const selezionati = rosa.calciatori.filter((c) => scelti.includes(c.id)).length;

  return (
    <View style={stiliSchede.scheda}>
      <Text style={stiliSchede.nomeRosa}>
        {rosa.nome} · {selezionati} {selezionati === 1 ? 'selezionato' : 'selezionati'}
      </Text>
      {RUOLI.map(({ ruolo, titolo }) => {
        const calciatori = rosa.calciatori.filter((c) => c.ruolo === ruolo);
        if (calciatori.length === 0) return null;

        return (
          <View key={ruolo}>
            <Text style={stiliSchede.ruolo}>{titolo}</Text>
            {calciatori.map((calciatore) => (
              <RigaCalciatore
                key={calciatore.id}
                calciatore={calciatore}
                squadra={rosa.nome}
                bonusGol={bonusGol}
                scelto={scelti.includes(calciatore.id)}
                onPress={onCambia && (() => onCambia(calciatore.id))}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

type PropRiga = {
  calciatore: Calciatore;
  squadra: string;
  bonusGol: number;
  scelto: boolean;
  onPress?: () => void;
};

function RigaCalciatore({ calciatore, squadra, bonusGol, scelto, onPress }: PropRiga) {
  const nome = `${calciatore.nome} ${calciatore.cognome}`;

  const spento = !onPress;

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${nome}, ${squadra}`}
      aria-checked={scelto}
      aria-disabled={spento}
      disabled={spento}
      onPress={onPress}
      style={[stiliSchede.calciatore, spento && stiliSchede.calciatoreSpento]}>
      <View
        style={[
          scelto || !spento ? stili.casella : stili.casellaSpenta,
          scelto && stili.casellaScelta,
        ]}>
        {scelto && <Icona nome="spunta" colore={Colors.light.textOnAction} dimensione={14} />}
      </View>
      <Text style={[stiliSchede.nomeCalciatore, spento && stiliSchede.nomeCalciatoreSpento]}>{nome}</Text>
      {onPress ? (
        <Text style={stiliSchede.bonus}>{formattaBonusGol(bonusGol)}</Text>
      ) : (
        <Icona nome="lucchetto" colore={Colors.light.bordoCasella} dimensione={14} />
      )}
    </Pressable>
  );
}
