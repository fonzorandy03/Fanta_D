// Dashboard della Home (mockup FD-MU-6, FD-RF-33): testata con saluto, prossima partita in
// casa della squadra del cuore e posizione in classifica, poi il risultato della giornata.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
    </View>
  );
}

/** Logo ricomposto con testo: nel progetto non c'è un'immagine adatta allo sfondo blu. */
function Logo() {
  return (
    <View accessible accessibilityLabel="FantaD" style={stili.logo}>
      <View style={stili.simbolo}>
        <Text style={stili.letteraSimbolo}>D</Text>
      </View>
      <Text style={stili.nomeLogo}>
        Fanta<Text style={stili.arancione}>D</Text>
      </Text>
    </View>
  );
}

function ProssimaPartita({ dashboard }: { dashboard: DatiDashboard }) {
  const { leghe, squadraCuore } = dashboard;
  const partita = squadraCuore?.prossimaPartitaInCasa;
  const unica = leghe.length === 1 ? leghe[0] : null;
  const inClassifica = leghe.length > 1 ? leghe.filter((lega) => lega.classifica) : [];

  return (
    <View style={stili.prossima}>
      <View style={stili.rigaTestata}>
        <View style={stili.incontro}>
          <Text style={stili.etichettaPartita}>
            {partita
              ? `Prossima partita in casa · ${dataEOra(partita.dataOra)}`
              : 'Prossima partita in casa'}
          </Text>
          {!squadraCuore && (
            <Text style={stili.messaggioTestata}>Non hai ancora scelto una squadra del cuore.</Text>
          )}
          {squadraCuore && (
            <View style={stili.squadre}>
              <View style={stili.pallino} />
              <Text style={stili.squadraTestata}>{squadraCuore.nome}</Text>
              {partita && (
                <>
                  <Text style={stili.contro}>vs</Text>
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

/** Testata blu: logo e slogan ci sono sempre, saluto e partita quando arrivano i dati. */
function Testata({ dashboard }: { dashboard: DatiDashboard | null }) {
  const margini = useSafeAreaInsets();
  // sul web la barra delle schede sta in alto, sopra il contenuto
  const sopra = Platform.OS === 'web' ? 96 : margini.top + 16;

  return (
    <View style={[stili.testata, { paddingTop: sopra }]}>
      <View style={[stili.colonna, stili.contenutoTestata]}>
        <Logo />
        <View>
          {dashboard && <Text style={stili.saluto}>{`Ciao, ${dashboard.nomeUtente}`}</Text>}
          <Text accessibilityRole="header" style={stili.slogan}>
            {'Il fantacalcio\ndella Serie D'}
          </Text>
        </View>
        {dashboard && <ProssimaPartita dashboard={dashboard} />}
      </View>
    </View>
  );
}

function Squadra(props: { nome: string; colore: string; coloreTesto: string }) {
  const { nome, colore, coloreTesto } = props;

  return (
    <View style={stili.squadra}>
      <View style={[stili.cerchio, { backgroundColor: colore }]}>
        <Text style={[stili.testoCerchio, { color: coloreTesto }]}>{iniziali(nome)}</Text>
      </View>
      <Text style={stili.nomeSquadra}>{nome}</Text>
    </View>
  );
}

function CardScheda({ intestazione, scheda }: { intestazione: string; scheda: SchedaRisultato }) {
  const conRisultato = scheda.golCasa !== null && scheda.golOspite !== null;

  return (
    <View style={stili.riquadro}>
      <View style={stili.intestazione}>
        <Text style={stili.dettaglio}>{intestazione}</Text>
        <View style={stili.pubblicati}>
          <View style={stili.pallino} />
          <Text style={stili.testoPubblicati}>Punteggi pubblicati</Text>
        </View>
      </View>
      <View style={stili.partita}>
        <Squadra nome={scheda.squadraCasa} colore="#1F5F99" coloreTesto="#FFFFFF" />
        <View style={stili.centro}>
          <Text style={stili.gol}>
            {conRisultato ? `${scheda.golCasa} — ${scheda.golOspite}` : '– — –'}
          </Text>
          {conRisultato && <Text style={stili.dettaglio}>Risultato finale</Text>}
        </View>
        <Squadra nome={scheda.squadraOspite} colore="#F58220" coloreTesto="#2E323B" />
      </View>
      <View style={stili.tuaScheda}>
        <Text style={stili.testoTuaScheda}>La tua scheda</Text>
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
      {!risultato && (
        <View style={stili.riquadro}>
          {!conTitolo && <Text style={stili.nome}>{lega.nome}</Text>}
          <Text style={stili.dettaglio}>Nessun risultato pubblicato</Text>
        </View>
      )}
      {risultato?.schede.map((scheda) => (
        <CardScheda
          key={scheda.idPartita}
          intestazione={`Giornata ${risultato.numeroGiornata} · ${lega.girone}`}
          scheda={scheda}
        />
      ))}
      {risultato && risultato.schede.length > 1 && (
        <View style={[stili.riquadro, stili.totale]}>
          <Text style={stili.nome}>Totale giornata</Text>
          <Text style={stili.puntiScheda}>{`${punti(risultato.punteggio)} pt`}</Text>
        </View>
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

  return (
    <View>
      <Testata dashboard={stato.fase === 'dati' ? stato.dashboard : null} />

      {/* senza accesso resta solo la testata: al login porta la sezione "Le mie leghe" */}
      {stato.fase !== 'non_autenticato' && (
        <View style={[stili.colonna, stili.corpo]}>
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
              <Text accessibilityRole="header" style={stili.titolo}>
                Risultato della giornata
              </Text>
              {stato.dashboard.leghe.length === 0 && (
                <Text style={stili.dettaglio}>Non partecipi ancora a nessuna lega.</Text>
              )}
              {stato.dashboard.leghe.map((lega) => (
                <RisultatoLega
                  key={lega.id}
                  lega={lega}
                  conTitolo={stato.dashboard.leghe.length > 1}
                />
              ))}
            </>
          )}
        </View>
      )}
    </View>
  );
}

const stili = StyleSheet.create({
  colonna: { alignSelf: 'center', width: '100%', maxWidth: 600 },
  corpo: { gap: 14, paddingHorizontal: 20, paddingTop: 24 },
  titolo: { color: '#2E323B', fontSize: 20, lineHeight: 26, fontWeight: '800' },
  testata: {
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: '#1F5F99',
    backgroundImage: 'linear-gradient(170deg, #1F5F99 0%, #0F2F52 100%)',
  },
  contenutoTestata: { gap: 20, paddingHorizontal: 20, paddingBottom: 24 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  simbolo: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#F58220',
    backgroundColor: '#FFFFFF',
  },
  letteraSimbolo: { color: '#F58220', fontSize: 18, lineHeight: 22, fontWeight: '900' },
  nomeLogo: { color: '#FFFFFF', fontSize: 26, lineHeight: 32, fontWeight: '900' },
  arancione: { color: '#F58220' },
  saluto: { color: '#DCE1E8', fontSize: 15, lineHeight: 20, marginBottom: 4 },
  slogan: { color: '#FFFFFF', fontSize: 30, lineHeight: 34, fontWeight: '800' },
  prossima: {
    gap: 12,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  rigaTestata: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  incontro: { flex: 1, gap: 8 },
  etichettaPartita: {
    color: '#F58220',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  squadre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  pallino: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#F58220' },
  squadraTestata: {
    flexShrink: 1,
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  contro: { color: '#DCE1E8', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  messaggioTestata: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  posizione: { alignItems: 'flex-end' },
  numeroPosizione: { color: '#FFFFFF', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  etichettaPosizione: {
    color: '#DCE1E8',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  rigaLega: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  legaTestata: { flex: 1, color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  blocco: { gap: 12 },
  riquadro: {
    gap: 16,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 3px 10px rgba(15, 47, 82, 0.07)',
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
  partita: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  squadra: { flex: 1, alignItems: 'center', gap: 8 },
  cerchio: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    boxShadow: '0px 4px 10px rgba(15, 47, 82, 0.16)',
  },
  testoCerchio: { fontSize: 15, fontWeight: '800' },
  nomeSquadra: {
    color: '#2E323B',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  centro: { alignItems: 'center', gap: 4 },
  gol: { color: '#2E323B', fontSize: 36, lineHeight: 42, fontWeight: '800' },
  tuaScheda: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#F4F6F9',
  },
  testoTuaScheda: { color: '#5B6270', fontSize: 15, lineHeight: 20 },
  puntiScheda: { color: '#1F5F99', fontSize: 16, lineHeight: 22, fontWeight: '800' },
  totale: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
