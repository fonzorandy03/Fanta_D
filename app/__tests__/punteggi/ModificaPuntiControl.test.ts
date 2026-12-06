import { ModificaPuntiControl } from '@/punteggi/control/ModificaPuntiControl';
import type { ClassificaDiLega, RigaConsultata } from '@/punteggi/dao/classificaDao';
import { modificaPunti } from '@/punteggi/dao/modificaPuntiDao';
import { MESSAGGI_MODIFICA } from '@/punteggi/validazione/modificaPunti';

jest.mock('@/punteggi/dao/modificaPuntiDao', () => ({ modificaPunti: jest.fn() }));

const salva = jest.mocked(modificaPunti);

const LUCA: RigaConsultata = {
  posizione: 1,
  utenteId: 'u-luca',
  partecipante: 'luca_bianchi',
  nomeSquadra: null,
  puntiTotali: 168.5,
  sonoIo: false,
};

const AGGIORNATA: ClassificaDiLega = {
  lega: 'Lega dell’Irpinia',
  ultimaGiornata: 12,
  dataAggiornamento: null,
  presidente: true,
  righe: [{ ...LUCA, puntiTotali: 170.5 }],
};

beforeEach(() => salva.mockReset());

it('salva un valore valido e dà la classifica aggiornata con la conferma', async () => {
  salva.mockResolvedValue(AGGIORNATA);

  await expect(ModificaPuntiControl.modifica('lega-1', LUCA, '170,5')).resolves.toEqual({
    ok: true,
    classifica: AGGIORNATA,
    conferma: 'I punti di luca_bianchi sono pari a 170,5',
  });
  expect(salva).toHaveBeenCalledWith('lega-1', 'u-luca', 170.5);
});

it.each([
  ['', MESSAGGI_MODIFICA.vuoto],
  ['170,3', MESSAGGI_MODIFICA.formato],
  ['2500', MESSAGGI_MODIFICA.intervallo],
])('con "%s" non salva e dice cosa correggere', async (valore, messaggio) => {
  await expect(ModificaPuntiControl.modifica('lega-1', LUCA, valore)).resolves.toEqual({
    ok: false,
    erroreCampo: messaggio,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('5.a: se il salvataggio non riesce lo dice e non cambia niente', async () => {
  salva.mockRejectedValue(new Error('Network request failed'));

  await expect(ModificaPuntiControl.modifica('lega-1', LUCA, '170,5')).resolves.toEqual({
    ok: false,
    erroreCampo: undefined,
    errore: MESSAGGI_MODIFICA.nonRiuscita,
  });
});

it('un messaggio dei controlli del server va sotto il campo', async () => {
  salva.mockRejectedValue({ message: MESSAGGI_MODIFICA.intervallo });

  await expect(ModificaPuntiControl.modifica('lega-1', LUCA, '170,5')).resolves.toEqual({
    ok: false,
    erroreCampo: MESSAGGI_MODIFICA.intervallo,
    errore: undefined,
  });
});

it('chi non è Presidente riceve il divieto', async () => {
  salva.mockRejectedValue({ code: '42501', message: 'x' });

  await expect(ModificaPuntiControl.modifica('lega-1', LUCA, '170,5')).resolves.toMatchObject({
    ok: false,
    errore: MESSAGGI_MODIFICA.soloPresidente,
  });
});
