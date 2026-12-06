// Sezione "Chi partecipa" della pagina della lega: dopo la creazione mostra il
// Presidente come unico partecipante (UC-FD-01 passo 6, card US_FD_03). La
// gestione dei partecipanti resta nella schermata "Partecipanti".
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  PartecipantiLegaControl,
  type EsitoPartecipanti,
} from '@/leghe/control/PartecipantiLegaControl';

export function PartecipantiLegaBoundary({ idLega }: { idLega: string }) {
  const [esito, impostaEsito] = useState<EsitoPartecipanti>();
  const [tentativo, impostaTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;
    void PartecipantiLegaControl.consulta(idLega).then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => {
      attivo = false;
    };
  }, [idLega, tentativo]);

  if (!esito) return <ActivityIndicator accessibilityLabel="Caricamento partecipanti" />;

  if (!esito.ok) {
    return (
      <View style={stili.sezione}>
        <ThemedText accessibilityRole="alert">{esito.errore}</ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            impostaEsito(undefined);
            impostaTentativo((valore) => valore + 1);
          }}>
          <ThemedText type="linkPrimary">Riprova</ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={stili.sezione}>
      <ThemedText accessibilityRole="header" type="smallBold">
        Chi partecipa ({esito.membri.length})
      </ThemedText>
      {esito.membri.map((membro) => (
        <ThemedText key={membro.id}>
          {`${membro.nomeUtente} · ${membro.presidente ? 'Presidente di Lega' : 'Fanta-Allenatore'}`}
        </ThemedText>
      ))}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: Spacing.two },
});
