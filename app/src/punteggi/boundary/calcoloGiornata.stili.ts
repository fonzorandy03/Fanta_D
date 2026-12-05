import { StyleSheet } from 'react-native';

// Stili propri del calcolo della giornata. Intestazione, elenco e pulsanti
// sono quelli delle schermate delle schede.
export const stiliCalcolo = StyleSheet.create({
  pallino: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#9AA3B0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pallinoScelto: { borderColor: '#1F5F99' },
  centro: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#1F5F99' },
  mancanti: { color: '#8A4500', fontSize: 13, lineHeight: 18 },
  scheda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  totale: { color: '#1F5F99', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  posizione: { minWidth: 32, color: '#2E323B', fontSize: 18, lineHeight: 24, fontWeight: '800' },
  pubblicazione: { gap: 8 },
  nota: { color: '#5A6270', fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
