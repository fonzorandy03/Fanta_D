import {
  esitoErroreModifica,
  MESSAGGI_MODIFICA,
  messaggioConfermaModifica,
  validaPunti,
} from '@/punteggi/validazione/modificaPunti';

// valori dei casi di test TC_4.2 (docs/TESTING/TCS.docx, 1.4.2)
it('TC_4.2_1: il campo vuoto non è valido', () => {
  expect(validaPunti('')).toEqual({ ok: false, errore: 'Inserisci un valore per i punti' });
  expect(validaPunti('   ')).toEqual({ ok: false, errore: MESSAGGI_MODIFICA.vuoto });
});

it('TC_4.2_2: 170,3 ha un decimale diverso da 0 e 5', () => {
  expect(validaPunti('170,3')).toEqual({
    ok: false,
    errore: 'Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5',
  });
});

it('TC_4.2_3: 2500 è fuori intervallo, con il segno meno tipografico nel messaggio', () => {
  const esito = validaPunti('2500');

  expect(esito).toEqual({ ok: false, errore: 'Il punteggio deve essere compreso tra −100 e 2000' });
  expect(MESSAGGI_MODIFICA.intervallo).toContain('−100');
});

it('TC_4.2_4: 170,5 è valido', () => {
  expect(validaPunti('170,5')).toEqual({ ok: true, punti: 170.5 });
});

it.each([
  ['168.5', 168.5],
  ['168,0', 168],
  ['168', 168],
  [' 7,5 ', 7.5],
  ['-0,5', -0.5],
  ['−0,5', -0.5],
  ['-100', -100],
  ['−100', -100],
  ['2000', 2000],
  ['0', 0],
  ['-0', 0],
])('accetta "%s"', (testo, punti) => {
  expect(validaPunti(testo)).toEqual({ ok: true, punti });
});

it.each(['abc', '12a', '1,2,3', '170,50', '170,25', '170,', ',5', '-', '+5', '1e3', '--5', '12 5'])(
  'NON accetta "%s": formato non valido',
  (testo) => {
    expect(validaPunti(testo)).toEqual({ ok: false, errore: MESSAGGI_MODIFICA.formato });
  },
);

it.each(['-100,5', '-101', '2000,5', '2001', '99999'])('NON accetta "%s": fuori intervallo', (testo) => {
  expect(validaPunti(testo)).toEqual({ ok: false, errore: MESSAGGI_MODIFICA.intervallo });
});

describe('errori del server', () => {
  it('i messaggi dei controlli vanno sotto il campo', () => {
    expect(esitoErroreModifica({ message: MESSAGGI_MODIFICA.intervallo })).toEqual({
      campo: MESSAGGI_MODIFICA.intervallo,
    });
  });

  it('il divieto dice che solo il Presidente modifica i punti', () => {
    expect(esitoErroreModifica({ code: '42501', message: 'x' })).toEqual({
      generale: MESSAGGI_MODIFICA.soloPresidente,
    });
  });

  it('ogni altro errore è un salvataggio non riuscito (5.a)', () => {
    expect(esitoErroreModifica(new Error('Network request failed'))).toEqual({
      generale: MESSAGGI_MODIFICA.nonRiuscita,
    });
    expect(esitoErroreModifica(undefined)).toEqual({ generale: MESSAGGI_MODIFICA.nonRiuscita });
  });
});

it('il messaggio di conferma dice i nuovi punti del partecipante', () => {
  expect(messaggioConfermaModifica('luca_bianchi', '170,5')).toBe('I punti di luca_bianchi sono pari a 170,5');
});
