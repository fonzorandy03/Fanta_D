// Sezione "Regolamento · Bonus e malus" del modulo "Crea nuova lega" (mockup
// FD-MU-7, card US_FD_11). I pulsanti − e + restano dentro i limiti.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icona, MessaggioErrore } from '@/components/ui';
import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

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
  const tema = useTheme();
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
        style={[
          stili.pulsante,
          { borderColor: tema.bordo, backgroundColor: tema.superficie },
          spento && stili.pulsanteSpento,
        ]}>
        <Icona nome={verso < 0 ? 'meno' : 'piu'} colore={tema.testoForte} dimensione={18} />
      </Pressable>
    );
  }

  return (
    <View style={stili.sezione}>
      <Text accessibilityRole="header" style={[stili.intestazione, { color: tema.testoDebole }]}>
        REGOLAMENTO · BONUS E MALUS
      </Text>
      <View style={[stili.riquadro, { backgroundColor: tema.superficie, borderColor: tema.bordo }]}>
        {VOCI.map(({ voce, etichetta }, indice) => (
          <View key={voce} style={[stili.voce, indice > 0 && [stili.separata, { borderTopColor: tema.bordo }]]}>
            <View style={stili.riga}>
              <Text style={[stili.etichetta, { color: tema.testoForte }]}>{etichetta}</Text>
              {pulsante(voce, etichetta, -1)}
              <Text
                testID={`valore-${voce}`}
                style={[stili.valore, { color: regolamento[voce] < 0 ? tema.danger : tema.link }]}>
                {formattaValore(regolamento[voce])}
              </Text>
              {pulsante(voce, etichetta, 1)}
            </View>
            {errori[voce] && <MessaggioErrore testo={errori[voce]} />}
          </View>
        ))}
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 8 },
  intestazione: { ...Tipografia.etichettaSezione, letterSpacing: 0.96 },
  riquadro: {
    borderRadius: Raggi.grande,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  voce: { minHeight: 56, justifyContent: 'center', gap: 4, paddingVertical: 8 },
  separata: { borderTopWidth: 1 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  etichetta: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  pulsante: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
  },
  pulsanteSpento: { opacity: 0.4 },
  valore: { width: 52, textAlign: 'center', fontSize: 17, lineHeight: 24, fontWeight: '700' },
});
