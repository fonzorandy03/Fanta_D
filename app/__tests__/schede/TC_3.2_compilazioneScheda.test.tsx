// Test di unità della compilazione della scheda di giornata (UC-FD-02).
// Un test per ogni caso TC_3.2_1–9: dati e oracolo vengono dal Test Case
// Specification. La validazione è quella vera, il DAO è simulato (Test Plan,
// sezione 6.3). Nei casi 8 e 9 si passa dalla schermata per vedere il messaggio.
import { fireEvent, render, screen } from '@testing-library/react-native';

import SchedaDiGiornataBoundary from '@/schede/boundary/SchedaDiGiornataBoundary';
import { CompilazioneSchedaControl } from '@/schede/control/CompilazioneSchedaControl';
import { leggiScheda, salvaScheda, type Rosa, type Scheda } from '@/schede/dao/schedaDao';
import { leggiGol, validaCalciatori } from '@/schede/validazione/scheda';

jest.mock('@/schede/dao/schedaDao', () => ({ leggiScheda: jest.fn(), salvaScheda: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiScheda);
const salva = jest.mocked(salvaScheda);

const RISULTATO_NON_VALIDO = 'Il risultato deve essere composto da numeri interi tra 0 e 20';
const NUMERO_CALCIATORI = 'Devi schierare esattamente 5 calciatori';

// Solofra (casa): 1–5, Sarnese (ospite): 11–15
const ROSSI = 1;
const ESPOSITO = 2;
const FERRARA = 3;
const ROMANO = 11;
const GALLO = 12;
const CONTI = 13;
const GRECO = 14;
const BRUNO = 15;

const CINQUE = [ROSSI, ESPOSITO, FERRARA, ROMANO, GALLO];
const COGNOMI = ['Rossi', 'Esposito', 'Ferrara', 'Romano', 'Gallo'];

const rosa = (id: number, nome: string, calciatori: [number, string][]): Rosa => ({
  id,
  nome,
  calciatori: calciatori.map(([idCalciatore, cognome]) => ({
    id: idCalciatore,
    nome: 'Nome',
    cognome,
    ruolo: 'difensore',
    schierato: false,
  })),
});

// scheda "Da compilare" della 12ª giornata, non ancora iniziata
const DA_COMPILARE: Scheda = {
  id: 'scheda-solofra-sarnese',
  idLega: 'lega-irpinia',
  numeroGiornata: 12,
  dataOra: '2026-12-13T14:00:00Z',
  inizioGiornata: '2026-12-13T14:00:00Z',
  chiusa: false,
  salvataAlmenoUnaVolta: false,
  golCasa: null,
  golOspite: null,
  bonusGol: 3,
  squadraCasa: rosa(1, 'Solofra', [
    [ROSSI, 'Rossi'],
    [ESPOSITO, 'Esposito'],
    [FERRARA, 'Ferrara'],
    [4, 'Marino'],
    [5, 'Costa'],
  ]),
  squadraOspite: rosa(2, 'Sarnese', [
    [ROMANO, 'Romano'],
    [GALLO, 'Gallo'],
    [CONTI, 'Conti'],
    [GRECO, 'Greco'],
    [BRUNO, 'Bruno'],
  ]),
};

const salvaCompilazione = (golCasa: string, golOspite: string, calciatori: number[]) =>
  CompilazioneSchedaControl.salva(DA_COMPILARE, { golCasa, golOspite, calciatori });

const valida = (calciatori: number[]) =>
  validaCalciatori(calciatori, DA_COMPILARE.squadraCasa, DA_COMPILARE.squadraOspite);

async function compilaSullaSchermata(golCasa: string, golOspite: string, daScegliere: string[]) {
  await render(<SchedaDiGiornataBoundary idScheda={DA_COMPILARE.id} />);
  await fireEvent.changeText(await screen.findByLabelText('Gol Solofra'), golCasa);
  await fireEvent.changeText(screen.getByLabelText('Gol Sarnese'), golOspite);
  for (const cognome of daScegliere) {
    await fireEvent.press(screen.getByRole('checkbox', { name: new RegExp(`${cognome},`) }));
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
}

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(DA_COMPILARE);
});

it('TC_3.2_1 gol della squadra di casa vuoti → errore', async () => {
  expect(leggiGol('')).toBeUndefined();
  await expect(salvaCompilazione('', '1', CINQUE)).resolves.toEqual({
    esito: 'errore',
    risultato: RISULTATO_NON_VALIDO,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_2 gol della squadra di casa maggiori di 20 → errore', async () => {
  expect(leggiGol('21')).toBeUndefined();
  await expect(salvaCompilazione('21', '1', CINQUE)).resolves.toEqual({
    esito: 'errore',
    risultato: RISULTATO_NON_VALIDO,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_3 gol della squadra ospite non interi → errore', async () => {
  expect(leggiGol('1,5')).toBeUndefined();
  await expect(salvaCompilazione('2', '1,5', CINQUE)).resolves.toEqual({
    esito: 'errore',
    risultato: RISULTATO_NON_VALIDO,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_4 gol della squadra ospite negativi → errore', async () => {
  expect(leggiGol('-1')).toBeUndefined();
  await expect(salvaCompilazione('2', '-1', CINQUE)).resolves.toEqual({
    esito: 'errore',
    risultato: RISULTATO_NON_VALIDO,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_5 numero di calciatori diverso da 5 → errore', async () => {
  const quattro = [ROSSI, ESPOSITO, ROMANO, GALLO];

  expect(valida(quattro)).toBe(NUMERO_CALCIATORI);
  await expect(salvaCompilazione('2', '1', quattro)).resolves.toEqual({
    esito: 'errore',
    calciatori: NUMERO_CALCIATORI,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_6 stesso calciatore schierato due volte → errore', async () => {
  const ripetuto = [ROSSI, ROSSI, ESPOSITO, ROMANO, GALLO];

  expect(valida(ripetuto)).toBe(NUMERO_CALCIATORI);
  await expect(salvaCompilazione('2', '1', ripetuto)).resolves.toEqual({
    esito: 'errore',
    calciatori: NUMERO_CALCIATORI,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_7 nessun calciatore del Solofra → errore', async () => {
  const soloSarnese = [ROMANO, GALLO, CONTI, GRECO, BRUNO];
  const messaggio = 'Non puoi salvare: manca almeno un calciatore del Solofra';

  expect(valida(soloSarnese)).toBe(messaggio);
  await expect(salvaCompilazione('2', '1', soloSarnese)).resolves.toEqual({
    esito: 'errore',
    calciatori: messaggio,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('TC_3.2_8 giornata iniziata con la scheda aperta → non più modificabile', async () => {
  // il pronostico era già stato salvato: 1–0 con gli stessi cinque calciatori
  const segna = (squadra: Rosa): Rosa => ({
    ...squadra,
    calciatori: squadra.calciatori.map((c) => ({ ...c, schierato: CINQUE.includes(c.id) })),
  });
  leggi.mockResolvedValue({
    ...DA_COMPILARE,
    salvataAlmenoUnaVolta: true,
    golCasa: 1,
    golOspite: 0,
    squadraCasa: segna(DA_COMPILARE.squadraCasa),
    squadraOspite: segna(DA_COMPILARE.squadraOspite),
  });
  // la chiusura la decide il server: qui la simula il DAO
  salva.mockResolvedValue({ esito: 'chiusa', salvataAlmenoUnaVolta: true });

  await compilaSullaSchermata('2', '1', []);

  expect(await screen.findByText('La scheda non è più modificabile')).toBeTruthy();
  expect(salva).toHaveBeenCalledWith(DA_COMPILARE.id, 2, 1, CINQUE);
  expect(screen.queryByRole('button', { name: 'Salva' })).toBeNull();
  // resta il pronostico salvato in precedenza
  expect(screen.getByLabelText('Gol Solofra: 1')).toBeTruthy();
  expect(screen.getByLabelText('Gol Sarnese: 0')).toBeTruthy();
});

it('TC_3.2_9 dati validi a giornata non iniziata → scheda salvata', async () => {
  salva.mockResolvedValue({ esito: 'salvata' });

  await compilaSullaSchermata('2', '1', COGNOMI);

  expect(await screen.findByText('Scheda salvata')).toBeTruthy();
  expect(salva).toHaveBeenCalledTimes(1);
  expect(salva).toHaveBeenCalledWith(DA_COMPILARE.id, 2, 1, CINQUE);
  expect(screen.getByLabelText('Gol Solofra').props.value).toBe('2');
  expect(screen.getByLabelText('Gol Sarnese').props.value).toBe('1');
  expect(screen.getByText('5/5')).toBeTruthy();
});
