import { ERRORE_LINK_RECUPERO, RecuperoCredenzialiControl } from '@/account/control/RecuperoCredenzialiControl';
import { apriSessioneRecupero, inviaLinkRecupero, salvaNuovaPassword } from '@/account/dao/recuperoCredenzialiDao';

jest.mock('@/account/dao/recuperoCredenzialiDao', () => ({
  apriSessioneRecupero: jest.fn(), inviaLinkRecupero: jest.fn(), salvaNuovaPassword: jest.fn(),
}));

beforeEach(() => jest.resetAllMocks());

test('rifiuta un indirizzo non valido prima della richiesta', async () => {
  await expect(RecuperoCredenzialiControl.richiediRecupero('mario@'))
    .resolves.toEqual({ ok: false, errore: 'Email in formato errato' });
  expect(inviaLinkRecupero).not.toHaveBeenCalled();
});

test('richiede il link con l’indirizzo senza spazi esterni', async () => {
  await expect(RecuperoCredenzialiControl.richiediRecupero(' mario@example.test '))
    .resolves.toEqual({ ok: true });
  expect(inviaLinkRecupero).toHaveBeenCalledWith('mario@example.test');
});

test('un link rifiutato dal servizio permette di richiederne un altro', async () => {
  jest.mocked(apriSessioneRecupero).mockRejectedValueOnce(new Error('scaduto'));
  await expect(RecuperoCredenzialiControl.apriLink('codice', 'flusso'))
    .resolves.toEqual({ ok: false, errore: ERRORE_LINK_RECUPERO });
  expect(apriSessioneRecupero).toHaveBeenCalledWith('codice', 'flusso');
});

test('una conferma diversa non salva la password', async () => {
  await expect(RecuperoCredenzialiControl.impostaNuovaPassword('Esempio' + '2026', 'diversa'))
    .resolves.toEqual({ ok: false, errore: 'Le password non coincidono' });
  expect(salvaNuovaPassword).not.toHaveBeenCalled();
});

test('invia la nuova password quando la conferma coincide', async () => {
  const password = 'Esempio' + '2026';
  await expect(RecuperoCredenzialiControl.impostaNuovaPassword(password, password)).resolves.toEqual({ ok: true });
  expect(salvaNuovaPassword).toHaveBeenCalledWith(password);
});

test.each(['Breve1', 'solominuscole2026', 'SOLOMAIUSCOLE2026', 'SenzaNumero'])(
  'rifiuta la password che non rispetta le regole: %s',
  async (password) => {
    await expect(RecuperoCredenzialiControl.impostaNuovaPassword(password, password)).resolves.toMatchObject({ ok: false });
    expect(salvaNuovaPassword).not.toHaveBeenCalled();
  },
);

test('mostra un messaggio specifico se la nuova password è uguale a quella attuale', async () => {
  jest.mocked(salvaNuovaPassword).mockRejectedValueOnce({ code: 'same_password' });
  const password = 'Esempio2026';
  await expect(RecuperoCredenzialiControl.impostaNuovaPassword(password, password)).resolves.toEqual({
    ok: false, errore: 'La nuova password deve essere diversa da quella attuale',
  });
});
