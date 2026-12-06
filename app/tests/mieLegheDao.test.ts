// US_FD_25: leggiMieLeghe in legaDao (FD-RF-25). Si simula solo il client Supabase.
import { leggiMieLeghe } from '@/leghe/dao/legaDao';

const LUCA = 'a2400000-0000-4000-8000-000000000001';

const mockSessione = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockRisposta = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getSession: () => mockSessione() },
    from: (tabella: string) => {
      mockFrom(tabella);
      return {
        select: (colonne: string) => {
          mockSelect(colonne);
          return {
            eq: (colonna: string, valore: string) => {
              mockEq(colonna, valore);
              return { overrideTypes: () => mockRisposta() };
            },
          };
        },
      };
    },
  },
}));

function riga(ruolo: string, id: string, nome: string, partecipanti: number) {
  return { ruolo, lega: { id, nome, girone: { nome: 'Girone G' }, partecipazione: [{ count: partecipanti }] } };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSessione.mockResolvedValue({ data: { session: { user: { id: LUCA } } }, error: null });
});

test('Extra: l’elenco parte da partecipazione filtrata sull’utente autenticato, ordinato per nome', async () => {
  mockRisposta.mockResolvedValue({
    data: [
      riga('fanta_allenatore', 'irpinia', 'Lega dell’Irpinia', 2),
      riga('presidente', 'amici', 'Lega degli amici', 3),
    ],
    error: null,
  });

  const leghe = await leggiMieLeghe();

  expect(mockFrom).toHaveBeenCalledWith('partecipazione');
  expect(mockSelect).toHaveBeenCalledWith('ruolo,lega(id,nome,girone(nome),partecipazione(count))');
  expect(mockEq).toHaveBeenCalledWith('utente_id', LUCA);
  expect(leghe).toEqual([
    { id: 'amici', nome: 'Lega degli amici', girone: 'Girone G', partecipanti: 3, presidente: true },
    { id: 'irpinia', nome: 'Lega dell’Irpinia', girone: 'Girone G', partecipanti: 2, presidente: false },
  ]);
});

test('Extra: senza sessione restituisce null senza interrogare il database', async () => {
  mockSessione.mockResolvedValue({ data: { session: null }, error: null });

  expect(await leggiMieLeghe()).toBeNull();
  expect(mockFrom).not.toHaveBeenCalled();
});

test('Extra: un errore del database viene rilanciato', async () => {
  const errore = new Error('permesso negato');
  mockRisposta.mockResolvedValue({ data: null, error: errore });

  await expect(leggiMieLeghe()).rejects.toBe(errore);
});
