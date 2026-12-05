// Sezione "Le mie leghe" (mockup FD-MU-6, FD-RF-25), usata da HomeBoundary e dalla
// scheda "Leghe", con la schermata scorrevole che le contiene.
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';
import { leggiMieLeghe, MESSAGGIO_ERRORE_TECNICO, type LegaPartecipata } from '@/leghe/api/legheApi';

type Stato =
  | { fase: 'caricamento' }
  | { fase: 'errore' }
  | { fase: 'elenco'; leghe: LegaPartecipata[] };

/** Prima lettera della prima e dell'ultima parola, come "LA" per "Lega degli amici". */
function iniziali(nome: string): string {
  const parole = nome.trim().split(/\s+/);
  const scelte = parole.length > 1 ? [parole[0], parole[parole.length - 1]] : parole;
  return scelte.map((parola) => parola.charAt(0)).join('').toUpperCase();
}

function SchedaLega({ lega }: { lega: LegaPartecipata }) {
  const partecipanti = `${lega.partecipanti} ${lega.partecipanti === 1 ? 'partecipante' : 'partecipanti'}`;

  return (
    <Pressable
      accessibilityRole="button"
      // SC_FD_12: dall'elenco si apre la schermata della lega
      onPress={() => router.push({ pathname: '/lega/[id]', params: { id: lega.id, nome: lega.nome } })}
      style={({ pressed }) => [stili.scheda, pressed && stili.premuto]}>
      <View style={stili.stemma}>
        <Text style={stili.testoStemma}>{iniziali(lega.nome)}</Text>
      </View>
      <View style={stili.dati}>
        <Text style={stili.nome}>{lega.nome}</Text>
        <Text style={stili.dettaglio}>{`${lega.girone} · ${partecipanti}`}</Text>
      </View>
      {lega.presidente && (
        <View style={stili.etichetta}>
          <Text style={stili.testoEtichetta}>Presidente</Text>
        </View>
      )}
    </Pressable>
  );
}

export function SezioneLeMieLeghe() {
  const [stato, impostaStato] = useState<Stato>({ fase: 'caricamento' });
  const [tentativo, impostaTentativo] = useState(0);

  // L'elenco si rilegge ogni volta che si torna sulla schermata (SC_FD_11 e SC_FD_12).
  useFocusEffect(
    useCallback(() => {
      let attivo = true;

      void leggiMieLeghe().then((esito) => {
        if (!attivo) return;
        if (esito.ok) {
          impostaStato({ fase: 'elenco', leghe: esito.leghe });
        } else if (esito.motivo === 'non_autenticato') {
          impostaStato({ fase: 'caricamento' });
          router.replace('/login');
        } else {
          impostaStato({ fase: 'errore' });
        }
      });

      return () => {
        attivo = false;
      };
      // "tentativo" cambia con "Riprova" e fa ripartire la lettura
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tentativo]),
  );

  function riprova() {
    impostaStato({ fase: 'caricamento' });
    impostaTentativo((numero) => numero + 1);
  }

  return (
    <View style={stili.sezione}>
      <View style={stili.intestazione}>
        <Text accessibilityRole="header" style={stili.titolo}>
          Le mie leghe
        </Text>
        <Link href="/crea-lega" asChild>
          <Pressable accessibilityRole="button" style={stili.creaLega}>
            <Text style={stili.testoPulsante}>+ Crea nuova lega</Text>
          </Pressable>
        </Link>
      </View>

      {stato.fase === 'caricamento' && <ActivityIndicator color="#1F5F99" />}

      {stato.fase === 'errore' && (
        <View style={stili.errore}>
          <Text accessibilityRole="alert" style={stili.testoErrore}>
            {MESSAGGIO_ERRORE_TECNICO}
          </Text>
          <Pressable accessibilityRole="button" onPress={riprova} style={stili.riprova}>
            <Text style={stili.testoPulsante}>Riprova</Text>
          </Pressable>
        </View>
      )}

      {stato.fase === 'elenco' && stato.leghe.map((lega) => <SchedaLega key={lega.id} lega={lega} />)}
    </View>
  );
}

export function SchermataScorrevole({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right']}>
      <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  contenuto: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    padding: 20,
    // sul web la barra delle schede sta in alto, sopra il contenuto
    paddingTop: Platform.OS === 'web' ? 96 : 20,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  sezione: { gap: 12 },
  intestazione: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titolo: { color: '#2E323B', fontSize: 20, lineHeight: 26, fontWeight: '800' },
  creaLega: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: '#F58220',
  },
  testoPulsante: { color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  scheda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
  },
  premuto: { opacity: 0.7 },
  stemma: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#1F5F99',
  },
  testoStemma: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  dati: { flex: 1, gap: 2 },
  nome: { color: '#2E323B', fontSize: 16, lineHeight: 22, fontWeight: '700' },
  dettaglio: { color: '#5B6270', fontSize: 13, lineHeight: 18 },
  etichetta: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#FDEEDF' },
  testoEtichetta: { color: '#8A4B08', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  errore: { alignItems: 'flex-start', gap: 8 },
  testoErrore: { color: '#B3261E', fontSize: 14, lineHeight: 20 },
  riprova: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
    backgroundColor: '#1F5F99',
  },
});
