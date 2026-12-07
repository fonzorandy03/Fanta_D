import { inviaInvitoEmail } from '@/leghe/dao/invitoDao';

const mockRpc = jest.fn();

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...argomenti: unknown[]) => mockRpc(...argomenti) } }));

const idLega = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';

beforeEach(() => mockRpc.mockReset());

test('l’invito parte dalla funzione del database e restituisce l’id', async () => {
  mockRpc.mockResolvedValueOnce({ data: { id_invito: 'invito-1' }, error: null });
  await expect(inviaInvitoEmail(idLega, 'luca@example.it')).resolves.toBe('invito-1');
  expect(mockRpc).toHaveBeenCalledWith('invia_invito_email', { p_lega_id: idLega, p_email: 'luca@example.it' });
});

test.each([
  ['P2020', 'email_non_valida'],
  ['P2021', 'presidente_richiesto'],
  ['P2022', 'destinatario_assente'],
  ['P2023', 'invito_duplicato'],
  ['42501', 'sessione_richiesta'],
  ['XX000', 'invio_fallito'],
])('l’errore %s del database diventa %s', async (code, codice) => {
  mockRpc.mockResolvedValueOnce({ data: null, error: { code, message: 'x' } });
  await expect(inviaInvitoEmail(idLega, 'luca@example.it')).rejects.toThrow(codice);
});

test.each([
  ['spedizione non riuscita', { codice: 'invio_fallito' }, 'invio_fallito'],
  ['invito già in attesa dopo la spedizione', { codice: 'invito_duplicato' }, 'invito_duplicato'],
  ['risposta vuota', null, 'invio_fallito'],
])('%s: l’esito restituito diventa un errore', async (_nome, data, codice) => {
  mockRpc.mockResolvedValueOnce({ data, error: null });
  await expect(inviaInvitoEmail(idLega, 'luca@example.it')).rejects.toThrow(codice);
});
