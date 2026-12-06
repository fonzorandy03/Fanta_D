// Lettura e controllo del listone (US_FD_28).
// Questi test NON derivano dalla TCS, che non ha test case per FD-RF-28: sono
// ricavati dal requisito FD-RF-28 e dalla descrizione dell'Amministratore di
// Sistema nel RAD (gestione del listone, aggiunta nuovi acquisti).
import {
  MESSAGGI_LISTONE,
  leggiListone,
  messaggioErroreListone,
  testoRiepilogo,
} from '@/dati-sportivi/validazione/listone';

describe('leggiListone', () => {
  it('legge un calciatore per riga, saltando intestazione e righe vuote', () => {
    const testo = [
      'nome;cognome;ruolo;squadra',
      'Mario;Rossi;attaccante;Virtus Valle',
      '',
      '  Luca ; Bianchi ; PORTIERE ; Sporting Gargano  ',
    ].join('\n');

    expect(leggiListone(testo)).toEqual({
      ok: true,
      righe: [
        { riga: 2, nome: 'Mario', cognome: 'Rossi', ruolo: 'attaccante', squadra: 'Virtus Valle' },
        { riga: 4, nome: 'Luca', cognome: 'Bianchi', ruolo: 'portiere', squadra: 'Sporting Gargano' },
      ],
    });
  });

  it('accetta anche gli a capo di Windows', () => {
    const esito = leggiListone('Mario;Rossi;difensore;Virtus Valle\r\nLuca;Bianchi;centrocampista;Virtus Valle');
    expect(esito.ok && esito.righe.map((r) => r.riga)).toEqual([1, 2]);
  });

  it.each([
    ['', MESSAGGI_LISTONE.vuoto],
    ['\n  \n', MESSAGGI_LISTONE.vuoto],
    ['nome;cognome;ruolo;squadra', MESSAGGI_LISTONE.vuoto],
    ['Mario;Rossi;attaccante', MESSAGGI_LISTONE.campi(1)],
    ['Mario;Rossi;attaccante;Virtus;Valle', MESSAGGI_LISTONE.campi(1)],
    [';Rossi;attaccante;Virtus Valle', MESSAGGI_LISTONE.nomeCognome(1)],
    [`Mario;${'R'.repeat(51)};attaccante;Virtus Valle`, MESSAGGI_LISTONE.nomeCognome(1)],
    ['Mario;Rossi;ala;Virtus Valle', MESSAGGI_LISTONE.ruolo(1)],
    ['Mario;Rossi;attaccante; ', MESSAGGI_LISTONE.squadra(1)],
    [`Mario;Rossi;attaccante;${'V'.repeat(61)}`, MESSAGGI_LISTONE.squadra(1)],
  ])('con %j non è valido', (testo, errore) => {
    expect(leggiListone(testo)).toEqual({ ok: false, errore });
  });

  it('indica la prima riga non valida con il suo numero nel testo', () => {
    const testo = 'Mario;Rossi;attaccante;Virtus Valle\n\nLuca;Bianchi;libero;Virtus Valle';
    expect(leggiListone(testo)).toEqual({ ok: false, errore: MESSAGGI_LISTONE.ruolo(3) });
  });

  it('rifiuta lo stesso calciatore due volte, senza distinzione tra maiuscole e minuscole', () => {
    const testo = 'Mario;Rossi;attaccante;Virtus Valle\nMARIO;rossi;difensore;Sporting Gargano';
    expect(leggiListone(testo)).toEqual({
      ok: false,
      errore: MESSAGGI_LISTONE.ripetuto(2, 'MARIO', 'rossi', 1),
    });
  });

  it('conta i caratteri come il database: 50 lettere accentate vanno bene', () => {
    expect(leggiListone(`Niccolò;${'è'.repeat(50)};portiere;Virtus Valle`).ok).toBe(true);
  });

  it('rifiuta un listone con più di 10000 calciatori', () => {
    const righe = Array.from({ length: 10001 }, (_, i) => `Nome${i};Cognome${i};portiere;Virtus Valle`);
    expect(leggiListone(righe.join('\n'))).toEqual({ ok: false, errore: MESSAGGI_LISTONE.troppi });
  });
});

describe('messaggioErroreListone', () => {
  it('mostra così com’è un errore di validazione del database', () => {
    expect(messaggioErroreListone({ code: '22023', message: 'Riga 7: la squadra «Inesistente FC» non esiste' }))
      .toEqual({ messaggio: 'Riga 7: la squadra «Inesistente FC» non esiste', diRiga: true });
  });

  it('dice che solo l’Amministratore può aggiornare il listone', () => {
    expect(messaggioErroreListone({ code: '42501', message: 'permission denied' }))
      .toEqual({ messaggio: MESSAGGI_LISTONE.soloAmministratore, diRiga: false });
  });

  it.each([[new Error('rete')], [{ code: '08006', message: 'connessione persa' }], [undefined]])(
    'ogni altro errore è un aggiornamento non riuscito (%p)',
    (errore) => {
      expect(messaggioErroreListone(errore)).toEqual({ messaggio: MESSAGGI_LISTONE.nonRiuscito, diRiga: false });
    },
  );
});

it('il riepilogo elenca aggiunti, aggiornati e invariati', () => {
  expect(testoRiepilogo(3, 2, 40)).toBe('Listone aggiornato: 3 aggiunti, 2 aggiornati, 40 invariati');
});
