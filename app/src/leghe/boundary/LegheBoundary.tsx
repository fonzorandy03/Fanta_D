import { Link, useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ConsultazioneLegaControl, type EsitoLeghe, type LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

type Proprieta = {
  titolo: string;
  idLega?: string;
  children: (leghe: LegaUtente[]) => ReactNode;
};

export function LegheBoundary(proprieta: Proprieta) {
  const attiva = useIsFocused();
  return attiva ? <ContenutoLeghe key={proprieta.idLega} {...proprieta} /> : null;
}

function ContenutoLeghe({ titolo, idLega, children }: Proprieta) {
  const [tentativo, impostaTentativo] = useState(0);
  const [esito, impostaEsito] = useState<EsitoLeghe>();

  useEffect(() => {
    let attivo = true;
    void ConsultazioneLegaControl.consulta(idLega).then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  function contenuto() {
    if (!esito) return <ActivityIndicator accessibilityLabel="Caricamento leghe" />;
    if (!esito.ok) {
      return (
        <>
          <ThemedText>{esito.errore}</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => {
            impostaEsito(undefined);
            impostaTentativo((valore) => valore + 1);
          }}>
            <ThemedText type="link">Riprova</ThemedText>
          </Pressable>
        </>
      );
    }
    if (esito.dati === null) {
      return <Link href="/login"><ThemedText type="link">Accedi</ThemedText></Link>;
    }
    return children(esito.dati);
  }

  return (
    <ThemedView style={stili.pagina}>
      <SafeAreaView style={stili.area}>
        <ScrollView contentContainerStyle={stili.contenuto}>
          <ThemedText type="title" accessibilityRole="header">{titolo}</ThemedText>
          {contenuto()}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const stili = StyleSheet.create({
  pagina: { flex: 1 },
  area: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  contenuto: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
  },
});
