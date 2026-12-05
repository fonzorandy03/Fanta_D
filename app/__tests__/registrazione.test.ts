import { RegistrazioneControl } from '@/account/control/RegistrazioneControl';
import { creaAccount } from '@/account/dao/registrazioneDao';
import { validaRegistrazione } from '@/account/validazione/registrazione';

jest.mock('@/account/dao/registrazioneDao', () => ({ creaAccount: jest.fn() }));

const valida = {
  nomeUtente: 'sara_conti',
  email: 'sara.conti@example.it',
  password: 'SaraConti26A',
  confermaPassword: 'SaraConti26A',
};
const messaggioNome = 'Il nome utente deve contenere da 3 a 20 caratteri tra lettere, numeri, punto e underscore';
const messaggioPassword = 'La password deve contenere da 8 a 50 caratteri, con almeno una maiuscola, una minuscola e un numero';
const inUso = 'Email o nome utente già in uso';

beforeEach(() => jest.resetAllMocks());

test.each([
  ['TC_1.1_1 nome troppo corto', { nomeUtente: 'sc' }, 'nomeUtente', messaggioNome],
  ['TC_1.1_2 nome in formato errato', { nomeUtente: 'sara conti!' }, 'nomeUtente', messaggioNome],
  ['TC_1.1_4 email vuota', { email: '' }, 'email', 'Email in formato errato'],
  ['TC_1.1_5 email in formato errato', { email: 'sara.conti@example' }, 'email', 'Email in formato errato'],
  ['TC_1.1_7 password corta', { password: 'Sara26A', confermaPassword: 'Sara26A' }, 'password', messaggioPassword],
  ['TC_1.1_8 password senza maiuscola', { password: 'saraconti26', confermaPassword: 'saraconti26' }, 'password', messaggioPassword],
  ['TC_1.1_9 conferma diversa', { confermaPassword: 'SaraConti27A' }, 'confermaPassword', 'Le password non coincidono'],
] as const)('%s', (_titolo, variazione, campo, messaggio) => {
  expect(validaRegistrazione({ ...valida, ...variazione })).toEqual({ [campo]: messaggio });
});

test.each([
  ['TC_1.1_3 nome utente già in uso', 'nome_utente_in_uso'],
  ['TC_1.1_6 email già in uso', 'email_exists'],
])('%s', async (_titolo, code) => {
  jest.mocked(creaAccount).mockRejectedValueOnce({ code });
  await expect(RegistrazioneControl.registra(valida)).resolves.toEqual({ ok: false, errore: inUso });
});

test('TC_1.1_10 una sessione attiva consente il passo 2 di 2', async () => {
  jest.mocked(creaAccount).mockResolvedValueOnce({
    user: null, session: { access_token: 'fixture' },
  } as Awaited<ReturnType<typeof creaAccount>>);
  await expect(RegistrazioneControl.registra(valida))
    .resolves.toEqual({ ok: true, dati: { stato: 'autenticato' } });
  expect(creaAccount).toHaveBeenCalledWith(valida);
});
