import {
  descrizionePronostico,
  formattaPuntiConSegno,
  formattaPuntiDettaglio,
  motivoCalciatore,
  notaRegolamento,
  segnoDeiPunti,
  sottotitoloDettaglio,
} from '@/punteggi/validazione/dettaglioPunteggio';

it('scrive i punti con la virgola e il segno meno tipografico', () => {
  expect(formattaPuntiDettaglio(10.5)).toBe('10,5');
  expect(formattaPuntiDettaglio(0)).toBe('0');
  expect(formattaPuntiDettaglio(-0.5)).toBe('−0,5');
  expect(formattaPuntiDettaglio(-0.5)).not.toContain('-');
});

it('mette il più davanti ai punti positivi', () => {
  expect(formattaPuntiConSegno(5)).toBe('+5');
  expect(formattaPuntiConSegno(2.5)).toBe('+2,5');
  expect(formattaPuntiConSegno(0)).toBe('0');
  expect(formattaPuntiConSegno(-6)).toBe('−6');
});

it('distingue punti positivi, negativi e zero', () => {
  expect(segnoDeiPunti(3)).toBe('positivo');
  expect(segnoDeiPunti(-0.5)).toBe('negativo');
  expect(segnoDeiPunti(0)).toBe('zero');
});

it('dice perché un calciatore ha preso quei punti', () => {
  expect(motivoCalciatore(1, 0)).toBe('Gol');
  expect(motivoCalciatore(2, 0)).toBe('2 gol');
  expect(motivoCalciatore(0, 1)).toBe('Ammonizione');
  expect(motivoCalciatore(0, 2)).toBe('2 ammonizioni');
  expect(motivoCalciatore(2, 1)).toBe('2 gol · 1 ammonizione');
  expect(motivoCalciatore(1, 2)).toBe('1 gol · 2 ammonizioni');
  expect(motivoCalciatore(0, 0)).toBe('—');
});

it('scrive il sottotitolo con le squadre e la giornata', () => {
  expect(sottotitoloDettaglio('Roccalbese', 'Fontebella', 10)).toBe('Roccalbese – Fontebella · Giornata 10');
});

it('scrive il pronostico, con il risultato reale solo se è sbagliato', () => {
  const reale = { golCasa: 2, golOspite: 1 };
  expect(descrizionePronostico('Casa', 'Ospite', { golCasa: 2, golOspite: 1 }, reale)).toBe('Casa 2 – 1 Ospite');
  expect(descrizionePronostico('Casa', 'Ospite', { golCasa: 1, golOspite: 1 }, reale)).toBe(
    'Casa 1 – 1 Ospite · risultato reale 2 – 1',
  );
});

it('riporta nella nota i valori del regolamento della lega', () => {
  expect(notaRegolamento(3, -0.5)).toBe(
    'Punti assegnati secondo il regolamento della lega: Gol +3, Ammonizione −0,5.',
  );
  expect(notaRegolamento(2.5, -1)).toBe(
    'Punti assegnati secondo il regolamento della lega: Gol +2,5, Ammonizione −1.',
  );
});
