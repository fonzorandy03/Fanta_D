import { StyleSheet } from 'react-native';

import { Colors, Raggi } from '@/constants/theme';

const C = Colors.light;

// Stili del dettaglio punteggio (mockup FD-MU-16). Schermata, attesa e testi
// di errore sono quelli delle altre schermate delle schede.
export const stiliDettaglio = StyleSheet.create({
  totale: {
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primary,
    borderRadius: 18,
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 70,
  },
  testoTotale: { color: C.testoSuIntestazione, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  valoreTotale: { color: C.testoSuIntestazione, fontSize: 30, lineHeight: 36, fontWeight: '700' },
  // arco arancione e stella: decorazione, tagliata dal bordo del riquadro
  arco: {
    position: 'absolute',
    top: -34,
    right: -36,
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 5,
    borderColor: C.accento,
    borderBottomColor: 'transparent',
    transform: [{ rotate: '-20deg' }],
  },
  stella: { position: 'absolute', top: 6, right: 14, color: C.accento, fontSize: 17, lineHeight: 20 },
  etichetta: {
    color: C.testoDebole,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.96,
    textTransform: 'uppercase',
  },
  elenco: {
    backgroundColor: C.superficie,
    borderRadius: Raggi.scheda,
    borderWidth: 1,
    borderColor: C.bordo,
    paddingHorizontal: 16,
  },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  rigaSeparata: { borderBottomWidth: 1, borderBottomColor: C.bordo },
  titoli: { flex: 1 },
  titoloRiga: { color: C.testoForte, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  motivo: { color: C.testoDebole, fontSize: 13, lineHeight: 18, marginTop: 2 },
  punti: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  positivo: { color: C.link },
  negativo: { color: C.danger },
  zero: { color: C.testoForte },
  nota: { color: C.testoDebole, fontSize: 13, lineHeight: 18 },
});
