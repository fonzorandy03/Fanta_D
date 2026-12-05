import {
  formattaPunti,
  formattaVariazione,
  MESSAGGI,
  messaggioErroreCalcolo,
  messaggioErrorePubblicazione,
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

it.each([MESSAGGI.giaPubblicata, MESSAGGI.daCalcolare])(
  'nella pubblicazione mostra il messaggio del server: %s',
  (message) => {
    expect(messaggioErrorePubblicazione({ code: 'P0001', message })).toBe(message);
  },
);

it('nella pubblicazione traduce il permesso negato', () => {
  expect(messaggioErrorePubblicazione({ code: '42501', message: 'permission denied' })).toBe(
    'Solo il Presidente di Lega può pubblicare la giornata',
  );
});

it.each([
  new Error('Network request failed'),
  { code: '23514', message: 'new row violates check constraint' },
  { code: 'P0001', message: MESSAGGI.datiNonDisponibili },
  undefined,
])('se la pubblicazione non riesce per altri motivi invita a riprovare (8.a)', (errore) => {
  expect(messaggioErrorePubblicazione(errore)).toBe('Pubblicazione non riuscita. Riprova.');
});

it('scrive i punti della giornata con il segno', () => {
  expect([15, 2.5, 0, -0.5].map(formattaVariazione)).toEqual(['+15', '+2,5', '+0', '-0,5']);
});
