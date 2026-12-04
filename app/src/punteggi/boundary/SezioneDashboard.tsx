// Dashboard della Home (mockup FD-MU-6, FD-RF-33): posizione in classifica e risultato
// della giornata per ogni lega, prossima partita in casa della squadra del cuore.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { MESSAGGIO_ERRORE_TECNICO } from '@/leghe/api/legheApi';
import {
  leggiDashboard,
  type DashboardLega,
  type DashboardSquadraCuore,
  type DatiDashboard,
} from '@/punteggi/api/dashboardApi';

type Stato =
  | { fase: 'caricamento' }
  | { fase: 'errore' }
  | { fase: 'non_autenticato' }
  | { fase: 'dati'; dashboard: DatiDashboard };

/** Punteggio con la virgola decimale, come "8,5". */
function punti(valore: number): string {
  return String(valore).replace('.', ',');
}

function dataEOra(iso: string): string {
  return new Date(iso).toLocaleString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function RiquadroLega({ lega }: { lega: DashboardLega }) {
  return (
    <View style={stili.riquadro}>
      <Text style={stili.nome}>{lega.nome}</Text>
      {lega.classifica && (
        <Text style={stili.valore}>
          {`${lega.classifica.posizione}° in classifica · ${punti(lega.classifica.punteggioTotale)} punti`}
        </Text>
      )}
      <Text style={stili.dettaglio}>
        {lega.risultato
          ? `Risultato giornata ${lega.risultato.numeroGiornata}: ${punti(lega.risultato.punteggio)} punti`
          : 'Nessun risultato pubblicato'}
      </Text>
    </View>
  );
}

function RiquadroSquadraCuore({ squadra }: { squadra: DashboardSquadraCuore | null }) {
  const partita = squadra?.prossimaPartitaInCasa;

  return (
    <View style={stili.riquadro}>
      <Text style={stili.etichetta}>Prossima partita in casa</Text>
      {!squadra && (
        <Text style={stili.dettaglio}>Non hai ancora scelto una squadra del cuore.</Text>
      )}
      {squadra && !partita && (
        <>
          <Text style={stili.nome}>{squadra.nome}</Text>
          <Text style={stili.dettaglio}>Nessuna partita in casa in programma.</Text>
        </>
      )}
      {squadra && partita && (
        <>
          <Text style={stili.nome}>{`${squadra.nome} - ${partita.avversaria}`}</Text>
          <Text style={stili.dettaglio}>
            {`Giornata ${partita.numeroGiornata} · ${dataEOra(partita.dataOra)}`}
          </Text>
        </>
      )}
    </View>
  );
}

export function SezioneDashboard() {
  const [stato, impostaStato] = useState<Stato>({ fase: 'caricamento' });
  const [tentativo, impostaTentativo] = useState(0);

  // I dati si rileggono ogni volta che si torna sulla Home (SC_FD_09).
  useFocusEffect(
    useCallback(() => {
      let attivo = true;

      void leggiDashboard().then((esito) => {
        if (!attivo) return;
        if (esito.ok) {
          impostaStato({ fase: 'dati', dashboard: esito.dashboard });
        } else {
          impostaStato({ fase: esito.motivo });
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

  // al login porta la sezione "Le mie leghe", nella stessa schermata
  if (stato.fase === 'non_autenticato') return null;

  return (
    <View style={stili.sezione}>
      <Text accessibilityRole="header" style={stili.titolo}>
        Dashboard
      </Text>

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

      {stato.fase === 'dati' && (
        <>
          {stato.dashboard.leghe.length === 0 && (
            <Text style={stili.dettaglio}>Non partecipi ancora a nessuna lega.</Text>
          )}
          {stato.dashboard.leghe.map((lega) => (
            <RiquadroLega key={lega.id} lega={lega} />
          ))}
          <RiquadroSquadraCuore squadra={stato.dashboard.squadraCuore} />
        </>
      )}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 12, marginBottom: Spacing.four },
  titolo: { color: '#2E323B', fontSize: 20, lineHeight: 26, fontWeight: '800' },
  riquadro: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
  },
  etichetta: { color: '#1F5F99', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  nome: { color: '#2E323B', fontSize: 16, lineHeight: 22, fontWeight: '700' },
  valore: { color: '#2E323B', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  dettaglio: { color: '#5B6270', fontSize: 13, lineHeight: 18 },
  errore: { alignItems: 'flex-start', gap: 8 },
  testoErrore: { color: '#B3261E', fontSize: 14, lineHeight: 20 },
  riprova: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
    backgroundColor: '#1F5F99',
  },
  testoPulsante: { color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '700' },
});
