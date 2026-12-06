// US_FD_31: scelta della squadra del cuore in GestioneSquadraControl (FD-RF-31,
// UC-FD-04). Si simula solo squadraCuoreDao. Risultati attesi da TCS §1.1.5 e TP §11.1.5.
import { GestioneSquadraControl, type Squadra } from '@/account/control/GestioneSquadraControl';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';

jest.mock('@/account/dao/squadraCuoreDao', () => ({
  leggiSquadre: jest.fn(),
  leggiSquadraCuore: jest.fn(),
  salvaSquadraCuore: jest.fn(),
}));

const squadre = jest.mocked(leggiSquadre);
const squadraCuore = jest.mocked(leggiSquadraCuore);
const salva = jest.mocked(salvaSquadraCuore);

const SOLOFRA: Squadra = { id: 11, nome: 'Solofra' };
const SARNESE: Squadra = { id: 12, nome: 'Sarnese' };
const ELENCO = [SARNESE, SOLOFRA];

const MESSAGGIO_SQUADRA = 'Seleziona una squadra del cuore dall’elenco';
const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';

beforeEach(() => jest.resetAllMocks());

test('TC_1.5_1 nessuna squadra selezionata → "Seleziona una squadra del cuore dall’elenco", niente salvato', async () => {
  const esito = await GestioneSquadraControl.salvaSquadraCuore(undefined, ELENCO);

  expect(esito).toEqual({ ok: false, errore: MESSAGGIO_SQUADRA });
  expect(salva).not.toHaveBeenCalled();
});

test('squadra che non è nell’elenco → stesso messaggio, niente salvato', async () => {
  const esito = await GestioneSquadraControl.salvaSquadraCuore(999, ELENCO);

  expect(esito).toEqual({ ok: false, errore: MESSAGGIO_SQUADRA });
  expect(salva).not.toHaveBeenCalled();
});

test('TC_1.5_2 prima scelta, nessuna squadra salvata: Solofra → associata al profilo', async () => {
  squadre.mockResolvedValueOnce(ELENCO);
  squadraCuore.mockResolvedValueOnce(undefined);
  salva.mockResolvedValueOnce();

  const scelta = await GestioneSquadraControl.caricaSceltaSquadra();
  expect(scelta).toEqual({ ok: true, squadre: ELENCO, squadraCuoreId: undefined });

  const esito = await GestioneSquadraControl.salvaSquadraCuore(SOLOFRA.id, ELENCO);

  expect(esito).toEqual({ ok: true });
  expect(salva).toHaveBeenCalledTimes(1);
  expect(salva).toHaveBeenCalledWith(SOLOFRA.id);
});

test('TC_1.5_3 Sarnese già salvata, sceglie Solofra → la nuova sostituisce la precedente', async () => {
  squadre.mockResolvedValueOnce(ELENCO);
  squadraCuore.mockResolvedValueOnce(SARNESE.id);
  salva.mockResolvedValueOnce();

  const scelta = await GestioneSquadraControl.caricaSceltaSquadra();
  expect(scelta).toEqual({ ok: true, squadre: ELENCO, squadraCuoreId: SARNESE.id });

  const esito = await GestioneSquadraControl.salvaSquadraCuore(SOLOFRA.id, ELENCO);

  expect(esito).toEqual({ ok: true });
  expect(salva).toHaveBeenCalledTimes(1);
  expect(salva).toHaveBeenCalledWith(SOLOFRA.id);
});

test('errore tecnico nel salvataggio → messaggio che invita a riprovare, resta la squadra precedente', async () => {
  salva.mockRejectedValueOnce(new Error('rete assente'));

  const esito = await GestioneSquadraControl.salvaSquadraCuore(SOLOFRA.id, ELENCO);

  expect(esito).toEqual({ ok: false, errore: MESSAGGIO_SALVATAGGIO });
  // il Control non scrive altro: sul profilo resta la Sarnese
  expect(salva).toHaveBeenCalledTimes(1);

  squadre.mockResolvedValueOnce(ELENCO);
  squadraCuore.mockResolvedValueOnce(SARNESE.id);
  await expect(GestioneSquadraControl.caricaSceltaSquadra()).resolves.toEqual({
    ok: true,
    squadre: ELENCO,
    squadraCuoreId: SARNESE.id,
  });
});

test('lettura delle squadre fallita → messaggio per l’utente', async () => {
  squadre.mockRejectedValueOnce(new Error('rete assente'));
  squadraCuore.mockResolvedValueOnce(undefined);

  await expect(GestioneSquadraControl.caricaSceltaSquadra()).resolves.toEqual({
    ok: false,
    errore: 'Impossibile caricare le squadre di Serie D.',
  });
});
