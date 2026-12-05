import { StyleSheet } from 'react-native';

// Stili propri della classifica di lega (mockup FD-MU-19). Intestazione,
// testi e messaggi sono quelli delle schermate delle schede; i colori sono
// quelli già usati nell'app.
export const stiliClassifica = StyleSheet.create({
  etichetta: {
    alignSelf: 'flex-start',
    color: '#1F5F99',
    backgroundColor: '#E4EDF7',
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  // la riga evidenziata arriva fino ai bordi della tabella
  tabella: { paddingHorizontal: 0, overflow: 'hidden' },
  testata: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  riga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rigaMia: { backgroundColor: '#E4EDF7' },
  dati: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  posizione: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primo: { backgroundColor: '#F58220' },
  podio: { backgroundColor: '#FDEEDF' },
  numero: { color: '#2E323B', fontSize: 15, lineHeight: 20, fontWeight: '800' },
  numeroPrimo: { color: '#FFFFFF' },
  punti: { color: '#2E323B', fontSize: 18, lineHeight: 24, fontWeight: '800', textAlign: 'right' },
  matita: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#F58220',
    backgroundColor: '#FDEEDF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matitaSpenta: { opacity: 0.5 },
  simboloMatita: { color: '#8A4500', fontSize: 18, lineHeight: 22 },
  nota: { flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
  testoNota: { flex: 1, color: '#8A4500', fontSize: 13, lineHeight: 18 },
});
