// Sezione "Regolamento · Bonus e malus" del modulo "Crea nuova lega" (mockup
// FD-MU-7, card US_FD_11). I pulsanti − e + restano dentro i limiti.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  formattaValore,
  LIMITI_REGOLAMENTO,
  spostaValore,
  type ErroriRegolamento,
  type Regolamento,
  type VoceRegolamento,
} from '@/leghe/validazione/regolamento';

const VOCI: { voce: VoceRegolamento; etichetta: string }[] = [
  { voce: 'bonusGol', etichetta: 'Gol' },
  { voce: 'malusAmmonizione', etichetta: 'Ammonizione' },
  { voce: 'bonusPronosticoEsatto', etichetta: 'Pronostico esatto' },
];

type Proprieta = {
  regolamento: Regolamento;
  errori: ErroriRegolamento;
  disabilitato: boolean;
  onCambia: (regolamento: Regolamento) => void;
};

export function SezioneRegolamento({ regolamento, errori, disabilitato, onCambia }: Proprieta) {
  function pulsante(voce: VoceRegolamento, etichetta: string, verso: -1 | 1) {
    const { minimo, massimo } = LIMITI_REGOLAMENTO[voce];
    const spento = disabilitato || regolamento[voce] === (verso < 0 ? minimo : massimo);

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${verso < 0 ? 'Diminuisci' : 'Aumenta'} ${etichetta}`}
        accessibilityState={{ disabled: spento }}
        disabled={spento}
        onPress={() =>
          onCambia({ ...regolamento, [voce]: spostaValore(voce, regolamento[voce], verso) })
        }
        style={[stili.pulsante, spento && stili.pulsanteSpento]}>
        <Text style={stili.segno}>{verso < 0 ? '−' : '+'}</Text>
      </Pressable>
    );
  }

  return (
    <View style={stili.sezione}>
      <Text accessibilityRole="header" style={stili.intestazione}>
        REGOLAMENTO · BONUS E MALUS
      </Text>
      <View style={stili.riquadro}>
        {VOCI.map(({ voce, etichetta }, indice) => (
          <View key={voce} style={[stili.voce, indice > 0 && stili.separata]}>
            <View style={stili.riga}>
              <Text style={stili.etichetta}>{etichetta}</Text>
              {pulsante(voce, etichetta, -1)}
              <Text
                testID={`valore-${voce}`}
                style={[stili.valore, regolamento[voce] < 0 && stili.valoreNegativo]}>
                {formattaValore(regolamento[voce])}
              </Text>
              {pulsante(voce, etichetta, 1)}
            </View>
            {errori[voce] && (
              <Text accessibilityRole="alert" style={stili.testoErrore}>
                {errori[voce]}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 8 },
  intestazione: { color: '#5B6472', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  riquadro: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  voce: { paddingVertical: 10, gap: 4 },
  separata: { borderTopWidth: 1, borderTopColor: '#DCE1E8' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  etichetta: { flex: 1, color: '#2E323B', fontSize: 16, lineHeight: 20, fontWeight: '600' },
  pulsante: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#E4EDF7',
  },
  pulsanteSpento: { opacity: 0.4 },
  segno: { color: '#1F5F99', fontSize: 22, lineHeight: 26, fontWeight: '700' },
  valore: {
    minWidth: 48,
    textAlign: 'center',
    color: '#1F5F99',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  valoreNegativo: { color: '#B3261E' },
  testoErrore: { color: '#B3261E', fontSize: 13, lineHeight: 18 },
});
