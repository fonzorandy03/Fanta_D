import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import { accediConPassword } from '@/account/dao/accessoDao';
import { validaAccesso } from '@/account/validazione/accesso';

jest.mock('@/account/dao/accessoDao', () => ({ accediConPassword: jest.fn() }));

beforeEach(() => jest.resetAllMocks());

test('TC_1.2_1 email senza dominio', () => {
  expect(validaAccesso('mario.rossi', 'FantaD2026')).toEqual({ email: 'Email in formato errato' });
});

test('TC_1.2_3 password vuota', () => {
  expect(validaAccesso('mario.rossi@example.it', '')).toEqual({ password: 'Inserisci la password' });
});

test.each([
  ['TC_1.2_2 email non registrata', 'nessuno@example.it', 'FantaD2026'],
  ['TC_1.2_4 password errata', 'mario.rossi@example.it', 'PasswordErrata2026'],
])('%s', async (_titolo, email, password) => {
  jest.mocked(accediConPassword).mockRejectedValueOnce({ code: 'invalid_credentials' });
  await expect(AutenticazioneControl.accedi(email, password))
    .resolves.toEqual({ ok: false, errore: 'Email o password non corretti' });
  expect(accediConPassword).toHaveBeenCalledWith(email, password);
});

test('TC_1.2_6 credenziali valide e sessione attiva', async () => {
  jest.mocked(accediConPassword).mockResolvedValueOnce({
    access_token: 'fixture',
  } as Awaited<ReturnType<typeof accediConPassword>>);
  await expect(AutenticazioneControl.accedi('mario.rossi@example.it', 'FantaD2026'))
    .resolves.toEqual({ ok: true, dati: undefined });
});
