import { CalcoloGiornataControl } from '@/punteggi/control/CalcoloGiornataControl';
import { calcolaPunteggiGiornata, leggiGiornateDaCalcolare } from '@/punteggi/dao/calcoloDao';
import { MESSAGGI } from '@/punteggi/validazione/calcoloGiornata';

jest.mock('@/punteggi/dao/calcoloDao', () => ({
  calcolaPunteggiGiornata: jest.fn(),
  leggiGiornateDaCalcolare: jest.fn(),
}));

const elenco = jest.mocked(leggiGiornateDaCalcolare);
const calcola = jest.mocked(calcolaPunteggiGiornata);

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
