// Elenco "Le mie leghe" (FD-RF-25, mockup FD-MU-6), nella Home e nella scheda "Leghe".
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ConsultazioneLegaControl, type LegaPartecipata } from '@/leghe/control/ConsultazioneLegaControl';

/**
 * Prima lettera della prima e dell'ultima parola; anche l'apostrofo separa le parole,
 * così "Lega dell'Irpinia" diventa "LI" e "Lega degli amici" "LA".
 */
export function iniziali(nome: string): string {
  const parole = nome.trim().split(/[\s'’]+/).filter(Boolean);
  const scelte = parole.length > 1 ? [parole[0], parole[parole.length - 1]] : parole;
  return scelte.map((parola) => parola.charAt(0)).join('').toUpperCase();
}

function SchedaLega({ lega }: { lega: LegaPartecipata }) {
  const partecipanti = `${lega.partecipanti} ${lega.partecipanti === 1 ? 'partecipante' : 'partecipanti'}`;

  return (
    <Link href={{ pathname: '/lega/[idLega]', params: { idLega: lega.id } }} asChild>
      <Pressable accessibilityRole="button" style={({ pressed }) => pressed && stili.premuto}>
        <ThemedView type="backgroundElement" style={stili.scheda}>
          <View style={stili.stemma}>
            <ThemedText type="smallBold" themeColor="textOnAction">{iniziali(lega.nome)}</ThemedText>
          </View>
          <View style={stili.dati}>
            <ThemedText type="smallBold">{lega.nome}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">{`${lega.girone} · ${partecipanti}`}</ThemedText>
          </View>
          {lega.presidente && (
            <ThemedView type="backgroundSelected" style={stili.etichetta}>
              <ThemedText type="small">Presidente</ThemedText>
            </ThemedView>
          )}
        </ThemedView>
      </Pressable>
    </Link>
  );
}

export default function ElencoLegheBoundary() {
  return (
    <LegheBoundary titolo="Le mie leghe" carica={ConsultazioneLegaControl.consultaMieLeghe}>
      {(leghe) => <>
      <Link href="/crea-lega" asChild>
        <Pressable accessibilityRole="button" style={stili.creaLega}>
          <ThemedText type="smallBold" themeColor="textOnAction">+ Crea nuova lega</ThemedText>
        </Pressable>
      </Link>
      {leghe.length === 0 ? (
        <ThemedText>Non fai ancora parte di una lega.</ThemedText>
      ) : (
        leghe.map((lega) => <SchedaLega key={lega.id} lega={lega} />)
      )}
      </>}
    </LegheBoundary>
  );
}

const stili = StyleSheet.create({
  creaLega: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: Colors.light.primary,
  },
  premuto: { opacity: 0.7 },
  scheda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  stemma: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.light.primary,
  },
  dati: { flex: 1, gap: Spacing.half },
  etichetta: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: Spacing.one },
});
