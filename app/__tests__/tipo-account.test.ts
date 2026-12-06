import { leggiTipoAccount } from '@/account/dao/accessoDao';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

const id = 'utente-test';
const caricaClient = async () => ({ supabase });

function risultatoProfilo(tipo_account: string) {
  const single = jest.fn().mockResolvedValue({ data: { tipo_account }, error: null });
  const eq = jest.fn().mockReturnValue({ single });
  const select = jest.fn().mockReturnValue({ eq });
  jest.mocked(supabase.from).mockReturnValueOnce({ select } as unknown as ReturnType<typeof supabase.from>);
  return { select, eq };
}

beforeEach(() => jest.resetAllMocks());

test.each(['standard', 'amministratore'] as const)('TC_1.2_5 il DAO conserva il ruolo %s', async (ruolo) => {
  const { select, eq } = risultatoProfilo(ruolo);
  await expect(leggiTipoAccount(id, caricaClient)).resolves.toBe(ruolo);
  expect(supabase.from).toHaveBeenCalledWith('utente');
  expect(select).toHaveBeenCalledWith('tipo_account');
  expect(eq).toHaveBeenCalledWith('id', id);
});

test('TC_1.2_5 il DAO rifiuta un ruolo non supportato', async () => {
  risultatoProfilo('sconosciuto');
  await expect(leggiTipoAccount(id, caricaClient)).rejects.toThrow('Tipo di account non supportato');
});
