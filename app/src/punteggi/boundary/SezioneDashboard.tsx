// Dashboard della Home (mockup FD-MU-6, FD-RF-33): testata con la prossima partita in casa
// della squadra del cuore e la posizione in classifica, poi il risultato della giornata.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { MESSAGGIO_ERRORE_TECNICO } from '@/leghe/api/legheApi';
import {
  leggiDashboard,
  type DashboardLega,
  type DatiDashboard,
  type SchedaRisultato,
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

/** Data breve della testata, come "ven 11 dic, 15:00" (mostrata in maiuscolo). */
function dataEOra(iso: string): string {
  const data = new Date(iso);
  const giorno = data.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
  const ora = data.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  return `${giorno}, ${ora}`;
}

/** Iniziali nel cerchio della squadra: "VV" per "Virtus Valle", "AT" per "Atletico". */
function iniziali(nome: string): string {
  const parole = nome.split(/\s+/).filter((parola) => /^\p{L}/u.test(parola));
  const scelte =
    parole.length > 1
      ? parole[0].charAt(0) + parole[parole.length - 1].charAt(0)
      : (parole[0] ?? nome).slice(0, 2);
  return scelte.toUpperCase();
}

function Posizione({ classifica }: { classifica: NonNullable<DashboardLega['classifica']> }) {
  return (
    <View style={stili.posizione}>
      <Text style={stili.numeroPosizione}>{`${classifica.posizione}°`}</Text>
      <Text style={stili.etichettaPosizione}>CLASSIFICA</Text>
      <Text style={stili.totaleClassifica}>{`${punti(classifica.punteggioTotale)} pt`}</Text>
    </View>
  );
}

function Testata({ dashboard }: { dashboard: DatiDashboard }) {
  const { leghe, squadraCuore } = dashboard;
  const partita = squadraCuore?.prossimaPartitaInCasa;
  const unica = leghe.length === 1 ? leghe[0] : null;
  const inClassifica = leghe.length > 1 ? leghe.filter((lega) => lega.classifica) : [];

  return (
    <View style={stili.testata}>
      <Text style={stili.etichettaPartita}>
        {partita ? `Prossima partita in casa · ${dataEOra(partita.dataOra)}` : 'Prossima partita in casa'}
      </Text>

      <View style={stili.rigaTestata}>
        <View style={stili.incontro}>
          {!squadraCuore && (
            <Text style={stili.messaggioTestata}>Non hai ancora scelto una squadra del cuore.</Text>
          )}
          {squadraCuore && (
            <View style={stili.squadre}>
              <View style={stili.pallino} />
              <Text style={stili.squadraTestata}>{squadraCuore.nome}</Text>
              {partita && (
                <>
                  <Text style={stili.contro}>VS</Text>
                  <Text style={stili.squadraTestata}>{partita.avversaria}</Text>
                </>
              )}
            </View>
          )}
          {squadraCuore && !partita && (
            <Text style={stili.messaggioTestata}>Nessuna partita in casa in programma.</Text>
          )}
        </View>
        {unica?.classifica && <Posizione classifica={unica.classifica} />}
      </View>

      {inClassifica.map(
        (lega) =>
          lega.classifica && (
            <View key={lega.id} style={stili.rigaLega}>
              <Text style={stili.legaTestata}>{lega.nome}</Text>
              <Posizione classifica={lega.classifica} />
            </View>
          ),
      )}
    </View>
  );
}

function Squadra({ nome, colore }: { nome: string; colore: string }) {
  return (
    <View style={stili.squadra}>
      <View style={[stili.cerchio, { backgroundColor: colore }]}>
        <Text style={stili.testoCerchio}>{iniziali(nome)}</Text>
      </View>
      <Text style={stili.nomeSquadra}>{nome}</Text>
    </View>
  );
}

function RigaScheda({ scheda }: { scheda: SchedaRisultato }) {
  const conRisultato = scheda.golCasa !== null && scheda.golOspite !== null;

  return (
    <View style={stili.scheda}>
      <View style={stili.partita}>
        <Squadra nome={scheda.squadraCasa} colore="#1F5F99" />
        <View style={stili.centro}>
          <Text style={stili.gol}>
            {conRisultato ? `${scheda.golCasa} — ${scheda.golOspite}` : '– — –'}
          </Text>
          {conRisultato && <Text style={stili.dettaglio}>Risultato finale</Text>}
        </View>
        <Squadra nome={scheda.squadraOspite} colore="#F58220" />
      </View>
      <View style={stili.tuaScheda}>
        <Text style={stili.dettaglio}>La tua scheda</Text>
        <Text style={stili.puntiScheda}>{`${punti(scheda.punteggio)} pt`}</Text>
      </View>
    </View>
  );
}

function RisultatoLega({ lega, conTitolo }: { lega: DashboardLega; conTitolo: boolean }) {
  const { risultato } = lega;

  return (
    <View style={stili.blocco}>
      {conTitolo && <Text style={stili.nome}>{lega.nome}</Text>}
      <View style={stili.riquadro}>
        {!risultato && (
          <>
            {!conTitolo && <Text style={stili.nome}>{lega.nome}</Text>}
            <Text style={stili.dettaglio}>Nessun risultato pubblicato</Text>
          </>
        )}
        {risultato && (
          <>
            <View style={stili.intestazione}>
              <Text style={stili.dettaglio}>
                {`Giornata ${risultato.numeroGiornata} · ${lega.girone}`}
              </Text>
              <View style={stili.pubblicati}>
                <View style={stili.pallino} />
                <Text style={stili.testoPubblicati}>Punteggi pubblicati</Text>
              </View>
            </View>
            {risultato.schede.map((scheda) => (
              <RigaScheda key={scheda.idPartita} scheda={scheda} />
            ))}
            <View style={stili.totale}>
              <Text style={stili.nome}>Totale giornata</Text>
              <Text style={stili.nome}>{`${punti(risultato.punteggio)} pt`}</Text>
            </View>
          </>
        )}
      </View>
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
          <Testata dashboard={stato.dashboard} />
          <Text accessibilityRole="header" style={stili.titolo}>
            Risultato della giornata
          </Text>
          {stato.dashboard.leghe.length === 0 && (
            <Text style={stili.dettaglio}>Non partecipi ancora a nessuna lega.</Text>
          )}
          {stato.dashboard.leghe.map((lega) => (
            <RisultatoLega key={lega.id} lega={lega} conTitolo={stato.dashboard.leghe.length > 1} />
          ))}
        </>
      )}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 12, marginBottom: Spacing.four },
  titolo: { color: '#2E323B', fontSize: 20, lineHeight: 26, fontWeight: '800' },
  testata: { gap: 10, padding: 20, borderRadius: 24, backgroundColor: '#1F5F99' },
  etichettaPartita: {
    color: '#FDEEDF',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  rigaTestata: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  incontro: { flex: 1, gap: 6 },
  squadre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  pallino: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#F58220' },
  squadraTestata: { flexShrink: 1, color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '700' },
  contro: { color: '#FDEEDF', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  messaggioTestata: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  posizione: { alignItems: 'flex-end' },
  numeroPosizione: { color: '#FFFFFF', fontSize: 30, lineHeight: 36, fontWeight: '800' },
  etichettaPosizione: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  totaleClassifica: { color: '#FDEEDF', fontSize: 12, lineHeight: 16 },
  rigaLega: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#DCE1E8',
  },
  legaTestata: { flex: 1, color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  blocco: { gap: 8 },
  riquadro: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
  },
  intestazione: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pubblicati: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  testoPubblicati: { color: '#8A4B08', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  scheda: { gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#DCE1E8' },
  partita: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  squadra: { flex: 1, alignItems: 'center', gap: 6 },
  cerchio: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  testoCerchio: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  nomeSquadra: {
    color: '#2E323B',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  centro: { alignItems: 'center', gap: 2 },
  gol: { color: '#2E323B', fontSize: 28, lineHeight: 34, fontWeight: '800' },
  tuaScheda: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F4F6F9',
  },
  puntiScheda: { color: '#1F5F99', fontSize: 16, lineHeight: 22, fontWeight: '800' },
  totale: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  nome: { color: '#2E323B', fontSize: 16, lineHeight: 22, fontWeight: '700' },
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
