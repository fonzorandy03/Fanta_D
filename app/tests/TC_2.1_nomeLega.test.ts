import { validaNomeLega } from '@/leghe/validazione/nomeLega';

const MESSAGGIO_NOME =
  'Il nome della lega deve contenere da 3 a 30 caratteri tra lettere, numeri, spazi, apostrofo o trattino';

test.each([
  ['TC_2.1_1 nome troppo corto', 'FC'],
  ['TC_2.1_2 nome con caratteri non ammessi', 'Lega #1 @Solofra'],
])('%s → errore', (_caso, nome) => {
  expect(validaNomeLega(nome)).toEqual({ ok: false, errore: MESSAGGIO_NOME });
});

test('nome valido "Lega dell’Irpinia" → accettato', () => {
  expect(validaNomeLega('Lega dell’Irpinia')).toEqual({ ok: true, nome: 'Lega dell’Irpinia' });
});
