// Parti comuni alle schermate delle schede.
import { Pressable, Text, View } from 'react-native';

import type { Calciatore, Rosa, Ruolo } from '@/schede/dao/schedaDao';

import { formattaBonusGol, siglaSquadra } from './formattazionePartita';
import { stiliSchede } from './schede.stili';
import { stili } from './selezionePartite.stili';

const RUOLI: { ruolo: Ruolo; titolo: string }[] = [
  { ruolo: 'portiere', titolo: 'Portieri' },
  { ruolo: 'difensore', titolo: 'Difensori' },
  { ruolo: 'centrocampista', titolo: 'Centrocampisti' },
  { ruolo: 'attaccante', titolo: 'Attaccanti' },
];

type PropIntestazione = { titolo: string; sottotitolo?: string; onIndietro: () => void };

export function Intestazione({ titolo, sottotitolo, onIndietro }: PropIntestazione) {
  return (
    <View style={stili.intestazione}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Indietro"
        onPress={onIndietro}
        style={stili.indietro}>
        <Text style={stili.freccia}>‹</Text>
      </Pressable>
      <View style={stili.titoli}>
        <Text accessibilityRole="header" style={stili.titolo}>{titolo}</Text>
        {sottotitolo && <Text style={stili.sottotitolo}>{sottotitolo}</Text>}
      </View>
    </View>
  );
}

export function Stemma({ nome, ospite }: { nome: string; ospite?: boolean }) {
  return (
    <View
      style={[stili.stemma, stiliSchede.stemma, ospite ? stiliSchede.stemmaOspite : stili.stemmaCasa]}>
      <Text style={stili.sigla}>{siglaSquadra(nome)}</Text>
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

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${nome}, ${squadra}`}
      aria-checked={scelto}
      aria-disabled={!onPress}
      disabled={!onPress}
      onPress={onPress}
      style={stiliSchede.calciatore}>
      <View style={[stili.casella, scelto && stili.casellaScelta]}>
        {scelto && <Text style={stili.spunta}>✓</Text>}
      </View>
      <Text style={stiliSchede.nomeCalciatore}>{nome}</Text>
      {onPress && <Text style={stiliSchede.bonus}>{formattaBonusGol(bonusGol)}</Text>}
    </Pressable>
  );
}
