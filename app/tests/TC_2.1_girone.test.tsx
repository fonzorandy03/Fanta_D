// Girone di Serie D di riferimento (UC-FD-01, card US_FD_38). La regola
// "girone obbligatorio" (TC_2.1_9) è già verificata sul Control in
// TC_2.1_creazioneLega.test.ts: qui la lettura dei gironi.
import { CreazioneLegaControl } from '@/leghe/control/CreazioneLegaControl';
import { leggiGironi } from '@/leghe/dao/legaDao';

const mockOrdina = jest.fn();
const mockSeleziona = jest.fn((_colonne: string) => ({ order: mockOrdina }));
const mockDa = jest.fn((_tabella: string) => ({ select: mockSeleziona }));

jest.mock('@/leghe/dao/legaDao', () => ({ creaLega: jest.fn(), leggiGironi: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: (tabella: string) => mockDa(tabella) } }));

const gironi = jest.mocked(leggiGironi);
const daoVero = jest.requireActual<typeof import('@/leghe/dao/legaDao')>('@/leghe/dao/legaDao');
const ELENCO = [
  { id: 3, nome: 'Girone G' },
  { id: 1, nome: 'Girone H' },
];

beforeEach(() => jest.clearAllMocks());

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
