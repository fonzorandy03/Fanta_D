// Control dell'aggiornamento del listone (US_FD_28).
// Questi test NON derivano dalla TCS, che non ha test case per FD-RF-28: sono
// ricavati dal requisito FD-RF-28 e dalla descrizione dell'Amministratore di
// Sistema nel RAD.
import { AggiornamentoListoneControl } from '@/dati-sportivi/control/AggiornamentoListoneControl';
import { aggiornaListone } from '@/dati-sportivi/dao/listoneDao';
import { MESSAGGI_LISTONE, type RigaListone } from '@/dati-sportivi/validazione/listone';

jest.mock('@/dati-sportivi/dao/listoneDao', () => ({ aggiornaListone: jest.fn() }));

const aggiorna = jest.mocked(aggiornaListone);

const RIGHE: RigaListone[] = [
  { riga: 1, nome: 'Mario', cognome: 'Rossi', ruolo: 'attaccante', squadra: 'Virtus Valle' },
];

beforeEach(() => aggiorna.mockReset());

it('prepara controlla il testo senza chiamare il server', () => {
  expect(AggiornamentoListoneControl.prepara('Mario;Rossi;attaccante;Virtus Valle')).toEqual({ ok: true, righe: RIGHE });
  expect(AggiornamentoListoneControl.prepara('')).toEqual({ ok: false, errore: MESSAGGI_LISTONE.vuoto });
  expect(aggiorna).not.toHaveBeenCalled();
});

it('aggiorna il listone e dà il riepilogo', async () => {
  aggiorna.mockResolvedValue({ aggiunti: 1, aggiornati: 2, invariati: 30 });

  await expect(AggiornamentoListoneControl.aggiorna(RIGHE)).resolves.toEqual({
    ok: true,
    riepilogo: { aggiunti: 1, aggiornati: 2, invariati: 30 },
    conferma: 'Listone aggiornato: 1 aggiunti, 2 aggiornati, 30 invariati',
  });
  expect(aggiorna).toHaveBeenCalledWith(RIGHE);
});

it('una riga rifiutata dal database è un errore di riga', async () => {
  aggiorna.mockRejectedValue({ code: '22023', message: 'Riga 1: la squadra «Virtus Valle» non esiste' });

  await expect(AggiornamentoListoneControl.aggiorna(RIGHE)).resolves.toEqual({
    ok: false,
    erroreRiga: 'Riga 1: la squadra «Virtus Valle» non esiste',
  });
});

it('chi non è Amministratore riceve il divieto', async () => {
  aggiorna.mockRejectedValue({ code: '42501', message: 'permission denied' });

  await expect(AggiornamentoListoneControl.aggiorna(RIGHE)).resolves.toEqual({
    ok: false,
    errore: MESSAGGI_LISTONE.soloAmministratore,
  });
});

it('un errore di rete è un aggiornamento non riuscito', async () => {
  aggiorna.mockRejectedValue(new Error('rete'));

  await expect(AggiornamentoListoneControl.aggiorna(RIGHE)).resolves.toEqual({
    ok: false,
    errore: MESSAGGI_LISTONE.nonRiuscito,
  });
});
