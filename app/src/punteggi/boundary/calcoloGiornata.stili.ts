import { StyleSheet } from 'react-native';

// Stili propri del calcolo della giornata. Intestazione, elenco e pulsanti
// sono quelli delle schermate delle schede.
export const stiliCalcolo = StyleSheet.create({
  pallino: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#9AA3B0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pallinoScelto: { borderColor: '#1F5F99' },
  centro: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1F5F99' },
  rigaScelta: { backgroundColor: '#E4EDF6', marginHorizontal: -16, paddingHorizontal: 16 },
  mancanti: { color: '#8A4500', fontSize: 13, lineHeight: 18 },
  scheda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  totale: { color: '#1F5F99', fontSize: 17, lineHeight: 24, fontWeight: '700' },
  posizione: { minWidth: 32, color: '#2E323B', fontSize: 18, lineHeight: 24, fontWeight: '800' },
  pubblicazione: { gap: 8 },
  nota: { color: '#5A6270', fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
