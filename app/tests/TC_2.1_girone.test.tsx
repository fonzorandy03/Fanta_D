// Girone di Serie D di riferimento (UC-FD-01, card US_FD_38). La regola
// "girone obbligatorio" (TC_2.1_9) è già verificata sul Control in
// TC_2.1_creazioneLega.test.ts: qui la lettura dei gironi e il campo del
// modulo. Control e validazione sono veri, il DAO è simulato.
import { fireEvent, render, screen } from '@testing-library/react-native';

import FormCreazioneLegaBoundary from '@/leghe/boundary/FormCreazioneLegaBoundary';
import { CreazioneLegaControl } from '@/leghe/control/CreazioneLegaControl';
import { creaLega, leggiGironi } from '@/leghe/dao/legaDao';

const mockOrdina = jest.fn();
const mockSeleziona = jest.fn((_colonne: string) => ({ order: mockOrdina }));
const mockDa = jest.fn((_tabella: string) => ({ select: mockSeleziona }));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
}));
jest.mock('@/leghe/dao/legaDao', () => ({ creaLega: jest.fn(), leggiGironi: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: (tabella: string) => mockDa(tabella) } }));

const gironi = jest.mocked(leggiGironi);
const daoVero = jest.requireActual<typeof import('@/leghe/dao/legaDao')>('@/leghe/dao/legaDao');
const ELENCO = [
  { id: 3, nome: 'Girone G' },
  { id: 1, nome: 'Girone H' },
];

beforeEach(() => jest.resetAllMocks());
beforeEach(() => {
  mockSeleziona.mockImplementation(() => ({ order: mockOrdina }));
  mockDa.mockImplementation(() => ({ select: mockSeleziona }));
});

test('DAO → legge id e nome dei gironi in ordine di nome', async () => {
  mockOrdina.mockResolvedValue({ data: ELENCO, error: null });

  await expect(daoVero.leggiGironi()).resolves.toEqual(ELENCO);
  expect(mockDa).toHaveBeenCalledWith('girone');
  expect(mockSeleziona).toHaveBeenCalledWith('id,nome');
  expect(mockOrdina).toHaveBeenCalledWith('nome');
});

test('DAO → l’errore del database arriva a chi chiama', async () => {
  mockOrdina.mockResolvedValue({ data: null, error: new Error('rete assente') });

  await expect(daoVero.leggiGironi()).rejects.toThrow('rete assente');
});

test('Control → restituisce i gironi', async () => {
  gironi.mockResolvedValueOnce(ELENCO);

  await expect(CreazioneLegaControl.elencoGironi()).resolves.toEqual({ ok: true, gironi: ELENCO });
});

test('Control → lettura fallita: messaggio per l’utente', async () => {
  gironi.mockRejectedValueOnce(new Error('rete assente'));

  await expect(CreazioneLegaControl.elencoGironi()).resolves.toEqual({
    ok: false,
    errore: 'Impossibile caricare i gironi di Serie D.',
  });
});

const MESSAGGIO_GIRONE = 'Seleziona il girone di Serie D di riferimento';
const campo = () => screen.findByRole('button', { name: 'Girone di Serie D di riferimento' });
const salva = () => fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

async function apriModulo() {
  await render(<FormCreazioneLegaBoundary />);
  await fireEvent.changeText(screen.getByTestId('nomeLega'), 'Lega dell’Irpinia');
}

test('il campo parte senza selezione e l’elenco chiuso', async () => {
  gironi.mockResolvedValue(ELENCO);

  await apriModulo();

  expect(await screen.findByText('Seleziona il girone')).toBeTruthy();
  expect(screen.queryByRole('radio')).toBeNull();
});

test('toccando il campo si sceglie un girone e l’elenco si chiude', async () => {
  gironi.mockResolvedValue(ELENCO);
  await apriModulo();

  await fireEvent.press(await campo());
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  await fireEvent.press(screen.getByRole('radio', { name: 'Girone G' }));

  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.getByText('Girone G')).toBeTruthy();
});

test('TC_2.1_9 "Salva" senza girone → errore sotto il campo, niente salvato', async () => {
  gironi.mockResolvedValue(ELENCO);
  await apriModulo();
  await campo();

  await salva();

  expect(await screen.findByText(MESSAGGIO_GIRONE)).toBeTruthy();
  expect(screen.getAllByText(MESSAGGIO_GIRONE)).toHaveLength(1);
  expect((await campo()).props.accessibilityHint).toBe(MESSAGGIO_GIRONE);
  expect(creaLega).not.toHaveBeenCalled();

  // scegliendo il girone il messaggio sparisce
  await fireEvent.press(await campo());
  await fireEvent.press(screen.getByRole('radio', { name: 'Girone G' }));
  expect(screen.queryByText(MESSAGGIO_GIRONE)).toBeNull();
});

test('mentre legge i gironi mostra il caricamento', async () => {
  gironi.mockReturnValue(new Promise(() => {}));

  await apriModulo();

  expect(screen.getByLabelText('Caricamento gironi')).toBeTruthy();
});

test('lettura fallita → messaggio e "Riprova"', async () => {
  gironi.mockRejectedValueOnce(new Error('rete assente')).mockResolvedValue(ELENCO);
  await apriModulo();

  expect(await screen.findByText('Impossibile caricare i gironi di Serie D.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await campo()).toBeTruthy();
});

test('nessun girone nel database → lo dice', async () => {
  gironi.mockResolvedValue([]);

  await apriModulo();

  expect(await screen.findByText('Nessun girone di Serie D disponibile.')).toBeTruthy();
});
