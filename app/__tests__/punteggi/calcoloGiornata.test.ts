import {
  formattaPunti,
  MESSAGGI,
  messaggioErroreCalcolo,
  validaSelezioneGiornata,
} from '@/punteggi/validazione/calcoloGiornata';

it('chiede di selezionare una giornata (4.a)', () => {
  expect(validaSelezioneGiornata(undefined)).toBe('Seleziona una giornata da calcolare');
  expect(validaSelezioneGiornata('giornata-1')).toBeUndefined();
});

it.each([
  MESSAGGI.nessunaGiornata,
  MESSAGGI.datiNonDisponibili,
  MESSAGGI.partiteNonConcluse,
  MESSAGGI.giaPubblicata,
])('mostra il messaggio del server: %s', (message) => {
  expect(messaggioErroreCalcolo({ code: 'P0001', message })).toBe(message);
});

it('traduce il permesso negato', () => {
  expect(messaggioErroreCalcolo({ code: '42501', message: 'permission denied' })).toBe(
    MESSAGGI.soloPresidente,
  );
});

it.each([new Error('Network request failed'), { code: '23503', message: 'foreign key' }, null])(
  'non mostra i dettagli degli errori imprevisti',
  (errore) => {
    expect(messaggioErroreCalcolo(errore)).toBe(MESSAGGI.calcoloNonRiuscito);
  },
);

it('scrive i punti con la virgola, senza arrotondare', () => {
  expect([0, 2.5, 7.5, -0.5, 10].map(formattaPunti)).toEqual(['0', '2,5', '7,5', '-0,5', '10']);
});
