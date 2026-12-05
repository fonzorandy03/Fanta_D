import {
  MESSAGGI_CLASSIFICA,
  nomeInClassifica,
  sottotitoloClassifica,
} from '@/punteggi/validazione/classifica';

it('il sottotitolo dice a quale giornata è aggiornata la classifica', () => {
  expect(sottotitoloClassifica('Lega Irpinia', 12)).toBe('Lega Irpinia · aggiornata alla Giornata 12');
});

it('senza giornate pubblicate il sottotitolo è solo il nome della lega', () => {
  expect(sottotitoloClassifica('Lega Demo', null)).toBe('Lega Demo');
});

it('la riga di chi consulta ha "(tu)"', () => {
  expect(nomeInClassifica('luca_bianchi', true)).toBe('luca_bianchi (tu)');
  expect(nomeInClassifica('anna.verdi', false)).toBe('anna.verdi');
});

it('il divieto ha lo stesso testo del database', () => {
  expect(MESSAGGI_CLASSIFICA.soloPartecipanti).toBe(
    'Solo i partecipanti della lega possono consultare la classifica',
  );
});
