import { Link, useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ConsultazioneLegaControl, type LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

type Esito<T> = { ok: true; dati: T[] | null } | { ok: false; errore: string };

type Proprieta<T> = {
  titolo: string;
  idLega?: string;
  /** Lettura delle leghe da mostrare; senza, ConsultazioneLegaControl.consulta(idLega). */
  carica?: () => Promise<Esito<T>>;
  children: (leghe: T[]) => ReactNode;
};

export function LegheBoundary<T = LegaUtente>(proprieta: Proprieta<T>) {
  const attiva = useIsFocused();
  return attiva ? <ContenutoLeghe key={proprieta.idLega} {...proprieta} /> : null;
}

function ContenutoLeghe<T>({ titolo, idLega, carica, children }: Proprieta<T>) {
  const [tentativo, impostaTentativo] = useState(0);
  const [esito, impostaEsito] = useState<Esito<T>>();

  useEffect(() => {
    let attivo = true;
    const lettura = carica
      ? carica()
      : (ConsultazioneLegaControl.consulta(idLega) as Promise<Esito<T>>);
    void lettura.then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => { attivo = false; };
    // carica è fissa per ogni schermata: la lettura riparte con idLega e con "Riprova"
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
