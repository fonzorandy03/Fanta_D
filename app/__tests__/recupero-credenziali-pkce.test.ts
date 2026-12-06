import { apriSessioneRecupero, inviaLinkRecupero, salvaNuovaPassword } from '@/account/dao/recuperoCredenzialiDao';

jest.mock('@/lib/installAuthStorage', () => ({}));
jest.mock('expo-linking', () => ({ createURL: () => 'https://app.example.test/nuova-password' }));

const email = 'mario@example.test';
const utente = { id: 'utente-test', email, aud: 'authenticated', app_metadata: {}, user_metadata: {} };
function base64Url(testo: string) {
  return btoa(testo).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

const accessToken = [
  base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' })),
  base64Url(JSON.stringify({ sub: utente.id, exp: 4102444800 })),
  'firma-di-test',
].join('.');

afterEach(() => jest.restoreAllMocks());

test('il client Supabase usa il verificatore PKCE del link e lo consuma dopo lo scambio', async () => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://supabase.example.test';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-publishable';
  const fetchAuth = jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    const corpo = init?.body ? JSON.parse(String(init.body)) : undefined;

    if (url.pathname === '/auth/v1/recover') {
      expect(corpo.email).toBe(email);
      return Response.json({});
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      expect(corpo.auth_code).toBe('codice-email');
      return Response.json({
        access_token: accessToken, refresh_token: 'refresh-test', expires_in: 3600,
        token_type: 'bearer', user: utente,
      });
    }
    if (url.pathname === '/auth/v1/user' && init?.method === 'PUT') {
      expect(corpo.password).toBe('Esempio2026');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer ' + accessToken);
      return Response.json(utente);
    }
    if (url.pathname === '/auth/v1/logout') {
      expect(url.searchParams.get('scope')).toBe('local');
      return new Response(null, { status: 204 });
    }
    throw new Error('Richiesta inattesa: ' + url.pathname);
  });

  await inviaLinkRecupero(email);
  const [richiesta, opzioniRichiesta] = fetchAuth.mock.calls[0];
  const redirect = new URL(new URL(String(richiesta)).searchParams.get('redirect_to') ?? '');
  expect(redirect.pathname).toBe('/nuova-password');

  await expect(apriSessioneRecupero('codice-email', '0'.repeat(32))).rejects.toThrow();
  expect(fetchAuth).toHaveBeenCalledTimes(1);

  await apriSessioneRecupero('codice-email');
  const [, opzioniScambio] = fetchAuth.mock.calls[1];
  const { code_verifier: verificatore } = JSON.parse(String(opzioniScambio?.body));
  const sfida = JSON.parse(String(opzioniRichiesta?.body));
  expect(verificatore).toBeTruthy();
  const sfidaAttesa = sfida.code_challenge_method === 's256'
    ? base64Url(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificatore)))))
    : verificatore;
  expect(sfida.code_challenge).toBe(sfidaAttesa);

  await salvaNuovaPassword('Esempio2026');
  expect(fetchAuth).toHaveBeenCalledTimes(4);
  await expect(apriSessioneRecupero('codice-email')).rejects.toThrow();
  expect(fetchAuth).toHaveBeenCalledTimes(4);
});
