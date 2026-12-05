import { creaAccount } from '@/account/dao/registrazioneDao';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { signUp: jest.fn() }, rpc: jest.fn() } }));

const dati = { nomeUtente: 'sara_conti', email: 'sara.conti@example.it', password: 'SaraConti26A', confermaPassword: 'SaraConti26A' };
const erroreAuth = { code: 'unexpected_failure', status: 500, message: 'Database error saving new user' };

beforeEach(() => jest.resetAllMocks());

test.each([true, false])('TC_1.1_3 errore generico Auth con nome duplicato: %s', async (duplicato) => {
  jest.mocked(supabase.auth.signUp).mockResolvedValueOnce({
    data: { user: null, session: null }, error: erroreAuth,
  } as Awaited<ReturnType<typeof supabase.auth.signUp>>);
  jest.mocked(supabase.rpc).mockResolvedValueOnce({ data: duplicato, error: null } as never);

  await expect(creaAccount(dati, async () => ({ supabase }))).rejects.toMatchObject(
    duplicato ? { code: 'nome_utente_in_uso' } : erroreAuth,
  );
  expect(supabase.rpc).toHaveBeenCalledWith('nome_utente_in_uso', { p_nome_utente: dati.nomeUtente });
});
