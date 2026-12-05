import { createClient } from '@supabase/supabase-js';

import { apriSessioneRecupero, inviaLinkRecupero, salvaNuovaPassword } from '@/account/dao/recuperoCredenzialiDao';

jest.mock('@/lib/installAuthStorage', () => ({}));
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));
jest.mock('expo-linking', () => ({ createURL: () => 'fantad://nuova-password' }));

const session = { access_token: 'fixture-token' };
const unsubscribe = jest.fn();
let notifica: (evento: string, sessione: typeof session) => void;

const auth = {
  onAuthStateChange: jest.fn((callback: typeof notifica) => {
    notifica = callback;
    return { data: { subscription: { unsubscribe } } };
  }),
  resetPasswordForEmail: jest.fn(),
  exchangeCodeForSession: jest.fn(),
  getSession: jest.fn(async () => ({ data: { session }, error: null })),
  updateUser: jest.fn(async () => ({ error: null })),
  signOut: jest.fn(async () => ({ error: null })),
};

beforeAll(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://supabase.example.test';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-publishable';
  jest.mocked(createClient).mockReturnValue({ auth } as unknown as ReturnType<typeof createClient>);
});

beforeEach(() => jest.clearAllMocks());

test('email sconosciuta e richiesta valida hanno lo stesso esito', async () => {
  auth.resetPasswordForEmail.mockResolvedValueOnce({ error: { code: 'user_not_found' } });
  await expect(inviaLinkRecupero('mario@example.test')).resolves.toBeUndefined();
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('mario@example.test', {
    redirectTo: 'fantad://nuova-password',
  });
});

test('una normale sessione di accesso non autorizza il recupero', async () => {
  auth.exchangeCodeForSession.mockImplementationOnce(async () => {
    notifica('SIGNED_IN', session);
    return { data: { session }, error: null };
  });
  await expect(apriSessioneRecupero('codice')).rejects.toThrow();
  await expect(salvaNuovaPassword('Esempio' + '2026')).rejects.toThrow();
  expect(auth.updateUser).not.toHaveBeenCalled();
  expect(unsubscribe).toHaveBeenCalled();
});

test('un callback di recupero permette un solo salvataggio', async () => {
  auth.exchangeCodeForSession.mockImplementationOnce(async () => {
    notifica('PASSWORD_RECOVERY', session);
    return { data: { session }, error: null };
  });
  await apriSessioneRecupero('codice', 'flusso');
  expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('codice', { flowId: 'flusso' });
  const password = 'Esempio' + '2026';
  await salvaNuovaPassword(password);
  expect(auth.updateUser).toHaveBeenCalledWith({ password });
  expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  await expect(salvaNuovaPassword(password)).rejects.toThrow();
});
