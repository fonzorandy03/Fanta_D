import { CalcoloGiornataControl } from '@/punteggi/control/CalcoloGiornataControl';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  pubblicaPunteggiGiornata,
} from '@/punteggi/dao/calcoloDao';
import { MESSAGGI } from '@/punteggi/validazione/calcoloGiornata';

jest.mock('@/punteggi/dao/calcoloDao', () => ({
  calcolaPunteggiGiornata: jest.fn(),
  leggiGiornateDaCalcolare: jest.fn(),
  pubblicaPunteggiGiornata: jest.fn(),
}));

const elenco = jest.mocked(leggiGiornateDaCalcolare);
const calcola = jest.mocked(calcolaPunteggiGiornata);
const pubblica = jest.mocked(pubblicaPunteggiGiornata);

beforeEach(() => jest.resetAllMocks());

it('restituisce le giornate da calcolare', async () => {
  elenco.mockResolvedValue({ lega: 'Lega Demo', giornate: [] });

  await expect(CalcoloGiornataControl.elencaGiornateDaCalcolare('lega-1')).resolves.toEqual({
    stato: 'pronto',
    lega: 'Lega Demo',
    giornate: [],
  });
  expect(elenco).toHaveBeenCalledWith('lega-1');
});

it('distingue il divieto da un elenco non disponibile', async () => {
  elenco.mockRejectedValueOnce({ code: '42501' }).mockRejectedValueOnce(new Error('rete'));

  await expect(CalcoloGiornataControl.elencaGiornateDaCalcolare('lega-1')).resolves.toEqual({
    stato: 'vietata',
    messaggio: MESSAGGI.soloPresidente,
  });
  await expect(CalcoloGiornataControl.elencaGiornateDaCalcolare('lega-1')).resolves.toEqual({
    stato: 'non_disponibile',
    messaggio: MESSAGGI.elencoNonDisponibile,
  });
});

it('senza una giornata selezionata non chiama il server (4.a)', async () => {
  await expect(CalcoloGiornataControl.calcolaGiornata(undefined)).resolves.toEqual({
    ok: false,
    errore: MESSAGGI.nessunaGiornata,
  });
  expect(calcola).not.toHaveBeenCalled();
});

it('restituisce il riepilogo del calcolo', async () => {
  const riepilogo = { idGiornata: 'giornata-1', numero: 1, schede: [] };
  calcola.mockResolvedValue(riepilogo);

  await expect(CalcoloGiornataControl.calcolaGiornata('giornata-1')).resolves.toEqual({
    ok: true,
    riepilogo,
  });
  expect(calcola).toHaveBeenCalledWith('giornata-1');
});

it('riporta gli errori del server', async () => {
  calcola.mockRejectedValue(new Error('Network request failed'));

  await expect(CalcoloGiornataControl.calcolaGiornata('giornata-1')).resolves.toEqual({
    ok: false,
    errore: MESSAGGI.calcoloNonRiuscito,
  });
});

it('pubblica la giornata e restituisce la classifica aggiornata', async () => {
  const pubblicazione = {
    idGiornata: 'giornata-1',
    numero: 1,
    dataAggiornamento: '2026-12-05T10:00:00+00:00',
    classifica: [],
  };
  pubblica.mockResolvedValue(pubblicazione);

  await expect(CalcoloGiornataControl.pubblicaGiornata('giornata-1')).resolves.toEqual({
    ok: true,
    pubblicazione,
  });
  expect(pubblica).toHaveBeenCalledWith('giornata-1');
});

it('riporta gli errori della pubblicazione (8.a)', async () => {
  pubblica
    .mockRejectedValueOnce(new Error('Network request failed'))
    .mockRejectedValueOnce({ code: 'P0001', message: MESSAGGI.giaPubblicata })
    .mockRejectedValueOnce({ code: '42501' });

  await expect(CalcoloGiornataControl.pubblicaGiornata('giornata-1')).resolves.toEqual({
    ok: false,
    errore: MESSAGGI.pubblicazioneNonRiuscita,
  });
  await expect(CalcoloGiornataControl.pubblicaGiornata('giornata-1')).resolves.toEqual({
    ok: false,
    errore: MESSAGGI.giaPubblicata,
  });
  await expect(CalcoloGiornataControl.pubblicaGiornata('giornata-1')).resolves.toEqual({
    ok: false,
    errore: MESSAGGI.soloPresidentePubblica,
  });
});
