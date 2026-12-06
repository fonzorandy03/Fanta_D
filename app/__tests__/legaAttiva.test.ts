import { scegliLegaAttiva } from '@/leghe/validazione/legaAttiva';

const a = { id: 'a', nome: 'Lega A', presidente: true };
const b = { id: 'b', nome: 'Lega B', presidente: false };

test('la lega aperta per ultima è quella attiva', () => {
  expect(scegliLegaAttiva([a, b], 'b')).toBe(b);
});

test('senza una lega aperta, l\'unica lega dell\'utente è quella attiva', () => {
  expect(scegliLegaAttiva([a], null)).toBe(a);
});

test('con più leghe e nessuna aperta non c\'è una lega attiva', () => {
  expect(scegliLegaAttiva([a, b], null)).toBeNull();
});

test('una lega aperta che non è più tra le leghe dell\'utente si ignora', () => {
  expect(scegliLegaAttiva([a], 'altra')).toBe(a);
  expect(scegliLegaAttiva([a, b], 'altra')).toBeNull();
});

test('senza leghe non c\'è una lega attiva', () => {
  expect(scegliLegaAttiva([], 'a')).toBeNull();
});
