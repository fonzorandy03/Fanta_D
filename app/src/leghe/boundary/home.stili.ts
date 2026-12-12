// Stili della Home (mockup FD-MU-6). Le misure che il tema non ha (titolo
// grande, posizione, risultato, trasparenze sull'intestazione) restano qui.
import { StyleSheet } from 'react-native';

import { MaxContentWidth, Raggi, Tipografia } from '@/constants/theme';

/** Fondo della campanella: lo stesso del pulsante indietro di Intestazione. */
export const BIANCO_VELATO = 'rgba(255, 255, 255, 0.15)';
/** Linea che separa il titolo dalla prossima partita. */
export const LINEA_INTESTAZIONE = 'rgba(255, 255, 255, 0.2)';

export const stiliHome = StyleSheet.create({
  schermata: { flex: 1 },
  contenuto: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 24,
  },
  sezione: { gap: 12 },
  link: Tipografia.piccoloForte,
  testoDebole: Tipografia.piccolo,

  // Intestazione
  intestazione: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderBottomLeftRadius: Raggi.intestazioneHome,
    borderBottomRightRadius: Raggi.intestazioneHome,
  },
  intestazioneInterna: { alignSelf: 'center', width: '100%', maxWidth: MaxContentWidth },
  rigaLogo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  campanella: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.medio,
  },
  rigaTitolo: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 8 },
  titoli: { flex: 1, gap: 4 },
  saluto: { ...Tipografia.sottotitolo, fontSize: 15, opacity: 0.85 },
  titoloHome: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  linea: { height: 1, marginTop: 16 },
  etichetta: { ...Tipografia.etichettaSezione, textTransform: 'uppercase', marginTop: 16 },
  rigaPartita: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 8, gap: 12 },
  partita: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  pallino: { width: 8, height: 8, borderRadius: 4 },
  squadra: { ...Tipografia.corpoForte, fontSize: 15, flexShrink: 1 },
  vs: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  testoIntestazione: Tipografia.piccolo,
  riprovaIntestazione: { ...Tipografia.piccoloForte, textDecorationLine: 'underline' },
  posizione: { alignItems: 'flex-end' },
  numeroGrande: { fontSize: 30, lineHeight: 34, fontWeight: '800' },
  etichettaPosizione: { ...Tipografia.etichettaSezione, textTransform: 'uppercase' },

  // Risultato della giornata
  schedaRisultato: { padding: 16, gap: 16 },
  rigaGiornata: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pubblicati: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rigaRisultato: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  squadraRisultato: { flex: 1, alignItems: 'center', gap: 8 },
  nomeSquadraRisultato: { ...Tipografia.corpoForte, textAlign: 'center' },
  punteggio: { alignItems: 'center', paddingTop: 4, gap: 2 },
  risultato: { fontSize: 36, lineHeight: 44, fontWeight: '800' },
  rigaScheda: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Raggi.riquadro,
  },
  puntiScheda: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statoScheda: { padding: 16, gap: 8, alignItems: 'flex-start' },

  // Accesso rapido
  tessere: { flexDirection: 'row', gap: 12 },
  // punti della scheda nel riquadro "La tua scheda"
  titoloTessera: Tipografia.corpoForte,

  // Ultimi incontri della lega
  schedaIncontri: { flexDirection: 'row', padding: 12, gap: 8 },
  incontro: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 2, borderRadius: Raggi.riquadro },
  puntiIncontro: { fontSize: 18, lineHeight: 24, fontWeight: '800' },

  // Le mie leghe
  leghe: { gap: 12 },
});
