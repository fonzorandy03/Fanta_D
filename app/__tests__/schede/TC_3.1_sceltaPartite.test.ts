// Test di unità della scelta delle partite di giornata (UC-FD-03).
// Un test per ogni caso TC_3.1_1–4: dati e oracolo vengono dal Test Case
// Specification. Il DAO è simulato (Test Plan, sezione 6.3).
import { ConfigurazioneGiornataControl } from '@/schede/control/ConfigurazioneGiornataControl';
import { salvaPartiteGiornata } from '@/schede/dao/giornataDao';
import { validaSelezione } from '@/schede/validazione/selezionePartite';

jest.mock('@/schede/dao/giornataDao', () => ({
  leggiGiornataCorrente: jest.fn(),
  salvaPartiteGiornata: jest.fn(),
}));

const salva = jest.mocked(salvaPartiteGiornata);

// "Lega dell'Irpinia", Girone G, 12ª giornata
const LEGA = 'lega-irpinia';
const GIORNATA = 12;
const SOLOFRA_SARNESE = 101;
const CAVESE_NOCERINA = 102;
const PARTITA_DEL_GIRONE_H = 201;

beforeEach(() => jest.resetAllMocks());

it('TC_3.1_1 nessuna partita selezionata → errore', async () => {
  const messaggio = 'Seleziona almeno una partita prima di salvare';

  expect(validaSelezione([])).toBe(messaggio);
  await expect(ConfigurazioneGiornataControl.salva(LEGA, GIORNATA, [])).resolves.toEqual({
    ok: false,
    errore: messaggio,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.1_2 partita di un altro girone → salvataggio bloccato', async () => {
  const messaggio = 'Le partite scelte non appartengono al girone della lega o alla giornata corrente';
  // il controllo del girone è del database: qui il DAO ne simula il rifiuto
  salva.mockRejectedValue({ code: 'P0001', message: messaggio });
  const partite = [SOLOFRA_SARNESE, PARTITA_DEL_GIRONE_H];

  await expect(ConfigurazioneGiornataControl.salva(LEGA, GIORNATA, partite)).resolves.toEqual({
    ok: false,
    errore: messaggio,
  });
  expect(salva).toHaveBeenCalledWith(LEGA, GIORNATA, partite);
});

it('TC_3.1_3 giornata già iniziata → errore', async () => {
  const messaggio = 'La giornata è già iniziata: le partite non possono più essere modificate';
  salva.mockRejectedValue({ code: 'P0001', message: messaggio });
  const partite = [SOLOFRA_SARNESE, CAVESE_NOCERINA];

  await expect(ConfigurazioneGiornataControl.salva(LEGA, GIORNATA, partite)).resolves.toEqual({
    ok: false,
    errore: messaggio,
  });
  expect(salva).toHaveBeenCalledWith(LEGA, GIORNATA, partite);
});

it('TC_3.1_4 due partite valide a giornata non iniziata → salvate', async () => {
  salva.mockResolvedValue();
  const partite = [SOLOFRA_SARNESE, CAVESE_NOCERINA];

  expect(validaSelezione(partite)).toBeUndefined();
  await expect(ConfigurazioneGiornataControl.salva(LEGA, GIORNATA, partite)).resolves.toEqual({
    ok: true,
  });
  expect(salva).toHaveBeenCalledTimes(1);
  expect(salva).toHaveBeenCalledWith(LEGA, GIORNATA, partite);
});
