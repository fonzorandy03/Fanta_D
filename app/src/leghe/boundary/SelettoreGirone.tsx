// Campo a tendina "Girone di Serie D di riferimento" del modulo "Crea nuova
// lega" (mockup FD-MU-7, card US_FD_38). Parte senza selezione.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { CreazioneLegaControl, type EsitoGironi } from '@/leghe/control/CreazioneLegaControl';

export const NESSUN_GIRONE = 'Nessun girone di Serie D disponibile.';

type Proprieta = {
  gironeId?: number;
  errore?: string;
  disabilitato: boolean;
  onSeleziona: (gironeId: number) => void;
};

export function SelettoreGirone({ gironeId, errore, disabilitato, onSeleziona }: Proprieta) {
  const [esito, impostaEsito] = useState<EsitoGironi>();
  const [tentativo, impostaTentativo] = useState(0);
  const [aperto, impostaAperto] = useState(false);

  useEffect(() => {
    let attivo = true;
    void CreazioneLegaControl.elencoGironi().then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => {
      attivo = false;
    };
  }, [tentativo]);

  function contenuto() {
    if (!esito) return <ActivityIndicator accessibilityLabel="Caricamento gironi" />;

    if (!esito.ok) {
      return (
        <View style={stili.avviso}>
          <Text accessibilityRole="alert" style={stili.testoErrore}>
            {esito.errore}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              impostaEsito(undefined);
              impostaTentativo((valore) => valore + 1);
            }}
            style={stili.riprova}>
            <Text style={stili.testoRiprova}>Riprova</Text>
          </Pressable>
        </View>
      );
    }

    if (esito.gironi.length === 0) return <Text style={stili.testo}>{NESSUN_GIRONE}</Text>;

    const scelto = esito.gironi.find((girone) => girone.id === gironeId);
    return (
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Girone di Serie D di riferimento"
          accessibilityValue={{ text: scelto?.nome ?? 'nessuna selezione' }}
          accessibilityHint={errore}
          accessibilityState={{ expanded: aperto, disabled: disabilitato }}
          disabled={disabilitato}
          onPress={() => impostaAperto((valore) => !valore)}
          style={[stili.campo, errore !== undefined && stili.campoErrore]}>
          <Text style={[stili.testo, !scelto && stili.segnaposto]}>
            {scelto?.nome ?? 'Seleziona il girone'}
          </Text>
          <Text style={stili.freccia}>{aperto ? '▴' : '▾'}</Text>
        </Pressable>
        {aperto && !disabilitato && (
          <View accessibilityRole="radiogroup" style={stili.elenco}>
            {esito.gironi.map((girone, indice) => (
              <Pressable
                key={girone.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: girone.id === gironeId }}
                onPress={() => {
                  onSeleziona(girone.id);
                  impostaAperto(false);
                }}
                style={[
                  stili.opzione,
                  indice > 0 && stili.separata,
                  girone.id === gironeId && stili.opzioneScelta,
                ]}>
                <Text style={stili.testo}>{girone.nome}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </>
    );
  }

  return (
    <View style={stili.sezione}>
      <Text style={stili.etichetta}>Girone di Serie D di riferimento</Text>
      {contenuto()}
      {errore && (
        <Text accessibilityRole="alert" style={stili.testoErrore}>
          {errore}
        </Text>
      )}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 4 },
  etichetta: { color: '#2E323B', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  campo: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  campoErrore: { borderWidth: 1.5, borderColor: '#B3261E' },
  testo: { color: '#2E323B', fontSize: 16, lineHeight: 20 },
  segnaposto: { color: '#5B6472' },
  freccia: { color: '#5B6472', fontSize: 16, lineHeight: 20 },
  elenco: {
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
  },
  opzione: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  separata: { borderTopWidth: 1, borderTopColor: '#DCE1E8' },
  opzioneScelta: { backgroundColor: '#E4EDF7' },
  avviso: { gap: 4 },
  testoErrore: { color: '#B3261E', fontSize: 13, lineHeight: 18 },
  riprova: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  testoRiprova: { color: '#1F5F99', fontSize: 14, lineHeight: 20, fontWeight: '700' },
});
