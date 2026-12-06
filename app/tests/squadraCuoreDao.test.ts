// US_FD_31: squadraCuoreDao (FD-RF-31, UC-FD-04). Si simula solo il client Supabase.
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';

const MARIO = 'a3100000-0000-4000-8000-000000000001';

const mockUtente = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockOrder = jest.fn();
const mockEq = jest.fn();
const mockUpdate = jest.fn();
const mockSingle = jest.fn();

// catena minima di supabase-js usata dal DAO
function mockQuery() {
  const catena = {
    select: (colonne: string) => {
      mockSelect(colonne);
      return catena;
    },
    order: (colonna: string) => mockOrder(colonna),
    eq: (colonna: string, valore: string) => {
      mockEq(colonna, valore);
      return catena;
    },
    update: (valori: object) => {
      mockUpdate(valori);
      return catena;
    },
    single: () => mockSingle(),
  };
  return catena;
}

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getUser: () => mockUtente() },
    from: (tabella: string) => {
      mockFrom(tabella);
      return mockQuery();
    },
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUtente.mockResolvedValue({ data: { user: { id: MARIO } }, error: null });
});

test('leggiSquadre → id e nome delle squadre in ordine di nome', async () => {
  const elenco = [{ id: 12, nome: 'Sarnese' }, { id: 11, nome: 'Solofra' }];
  mockOrder.mockResolvedValueOnce({ data: elenco, error: null });

  await expect(leggiSquadre()).resolves.toEqual(elenco);
  expect(mockFrom).toHaveBeenCalledWith('squadra');
  expect(mockSelect).toHaveBeenCalledWith('id,nome');
  expect(mockOrder).toHaveBeenCalledWith('nome');
});

test('leggiSquadre → l’errore del database arriva a chi chiama', async () => {
  mockOrder.mockResolvedValueOnce({ data: null, error: new Error('rete assente') });

  await expect(leggiSquadre()).rejects.toThrow('rete assente');
});

test('leggiSquadraCuore → la squadra salvata nel profilo dell’utente', async () => {
  mockSingle.mockResolvedValueOnce({ data: { squadra_cuore_id: 12 }, error: null });

  await expect(leggiSquadraCuore()).resolves.toBe(12);
  expect(mockFrom).toHaveBeenCalledWith('utente');
  expect(mockSelect).toHaveBeenCalledWith('squadra_cuore_id');
  expect(mockEq).toHaveBeenCalledWith('id', MARIO);
});

test('leggiSquadraCuore → nessuna squadra salvata', async () => {
  mockSingle.mockResolvedValueOnce({ data: { squadra_cuore_id: null }, error: null });

  await expect(leggiSquadraCuore()).resolves.toBeUndefined();
});

test('salvaSquadraCuore → aggiorna solo il profilo dell’utente', async () => {
  mockSingle.mockResolvedValueOnce({ data: { id: MARIO }, error: null });

  await expect(salvaSquadraCuore(11)).resolves.toBeUndefined();
  expect(mockFrom).toHaveBeenCalledWith('utente');
  expect(mockUpdate).toHaveBeenCalledWith({ squadra_cuore_id: 11 });
  expect(mockEq).toHaveBeenCalledWith('id', MARIO);
  expect(mockSelect).toHaveBeenCalledWith('id');
});

test('salvaSquadraCuore → l’errore del database arriva a chi chiama', async () => {
  mockSingle.mockResolvedValueOnce({ data: null, error: new Error('violazione chiave esterna') });

  await expect(salvaSquadraCuore(999)).rejects.toThrow('violazione chiave esterna');
});

test('senza utente autenticato non legge né salva', async () => {
  mockUtente.mockResolvedValue({ data: { user: null }, error: null });

  await expect(leggiSquadraCuore()).rejects.toThrow('Utente non autenticato');
  await expect(salvaSquadraCuore(11)).rejects.toThrow('Utente non autenticato');
  expect(mockUpdate).not.toHaveBeenCalled();
});
