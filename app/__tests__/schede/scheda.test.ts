import {
  erroreDiSalvataggio,
  leggiGol,
  MESSAGGI,
  messaggioMancaSquadra,
  validaCalciatori,
} from '@/schede/validazione/scheda';

const CASA = { nome: 'Angri', calciatori: [1, 2, 3, 4, 5, 6].map((id) => ({ id })) };
const OSPITE = { nome: 'Solofra', calciatori: [11, 12, 13, 14, 15].map((id) => ({ id })) };

it('accetta come gol solo gli interi tra 0 e 20 (4.a)', () => {
  expect(leggiGol('0')).toBe(0);
  expect(leggiGol('20')).toBe(20);
  expect(leggiGol(' 3 ')).toBe(3);
  for (const testo of ['', ' ', '21', '-1', '2.5', '2,5', 'due', '1e1']) {
    expect(leggiGol(testo)).toBeUndefined();
  }
});

it('accetta 5 calciatori con almeno uno per squadra', () => {
  expect(validaCalciatori([1, 2, 3, 4, 11], CASA, OSPITE)).toBeUndefined();
});

it('richiede esattamente 5 calciatori distinti (4.b)', () => {
  expect(validaCalciatori([1, 2, 3, 11], CASA, OSPITE)).toBe(MESSAGGI.numeroCalciatori);
  expect(validaCalciatori([1, 2, 3, 4, 11, 12], CASA, OSPITE)).toBe(MESSAGGI.numeroCalciatori);
  expect(validaCalciatori([1, 1, 2, 3, 11], CASA, OSPITE)).toBe(MESSAGGI.numeroCalciatori);
});

it('rifiuta i calciatori di un’altra partita', () => {
  expect(validaCalciatori([1, 2, 3, 11, 99], CASA, OSPITE)).toBe(MESSAGGI.calciatoriEstranei);
});

it('dice quale squadra manca (4.c)', () => {
  expect(validaCalciatori([1, 2, 3, 4, 5], CASA, OSPITE)).toBe(
    'Non puoi salvare: manca almeno un calciatore del Solofra',
  );
  expect(validaCalciatori([11, 12, 13, 14, 15], CASA, OSPITE)).toBe(messaggioMancaSquadra('Angri'));
});

it('mette gli errori del server accanto al loro campo', () => {
  expect(erroreDiSalvataggio({ message: MESSAGGI.risultatoNonValido })).toEqual({
    campo: 'risultato',
    messaggio: MESSAGGI.risultatoNonValido,
  });
  for (const message of [
    MESSAGGI.numeroCalciatori,
    MESSAGGI.calciatoriEstranei,
    messaggioMancaSquadra('Angri'),
  ]) {
    expect(erroreDiSalvataggio({ code: 'P0001', message })).toEqual({
      campo: 'calciatori',
      messaggio: message,
    });
  }
});

it('trasforma gli altri errori in messaggi comprensibili (5.a)', () => {
  expect(erroreDiSalvataggio(new Error('Network request failed'))).toEqual({
    campo: 'generale',
    messaggio: MESSAGGI.salvataggioNonRiuscito,
  });
  expect(erroreDiSalvataggio(undefined).messaggio).toBe(MESSAGGI.salvataggioNonRiuscito);
  expect(erroreDiSalvataggio({ code: '42501', message: 'x' }).messaggio).toBe(MESSAGGI.nonTua);
});
