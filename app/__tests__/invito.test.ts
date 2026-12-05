import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import { inviaInvitoEmail, leggiInviti } from '@/leghe/dao/invitoDao';

jest.mock('@/leghe/dao/invitoDao', () => ({
  inviaInvitoEmail: jest.fn(),
  leggiInviti: jest.fn(),
}));

const idLega = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';
const invio = jest.mocked(inviaInvitoEmail);

beforeEach(() => jest.resetAllMocks());

test.each([
  ['TC_2.2_1 email vuota → errore', ''],
  ['TC_2.2_2 email in formato errato → errore', 'luca.bianchi@example'],
])('%s', async (_nome, email) => {
  await expect(GestioneInvitoControl.inviaInvito(idLega, email))
    .resolves.toEqual({ ok: false, errore: 'Inserisci un indirizzo email valido' });
  expect(invio).not.toHaveBeenCalled();
});

test.each([
  ['TC_2.2_3 destinatario non registrato → errore', 'nessuno@example.it',
    'destinatario_assente', 'Nessun utente registrato con questa email'],
  ['TC_2.2_4 destinatario già in lega o invitato → errore', 'anna.verdi@example.it',
    'invito_duplicato', 'L’utente fa già parte della lega o ha già un invito in attesa'],
  ['TC_2.2_10 invio non riuscito → errore', 'luca.bianchi@example.it',
    'invio_fallito', 'Impossibile inviare l’invito. Riprova più tardi.'],
])('%s', async (_nome, email, codice, errore) => {
  invio.mockRejectedValueOnce(new Error(codice));
  await expect(GestioneInvitoControl.inviaInvito(idLega, email)).resolves.toEqual({ ok: false, errore });
  expect(invio).toHaveBeenCalledWith(idLega, email);
});

test('la conferma del DAO restituisce l’id e normalizza l’email', async () => {
  invio.mockResolvedValueOnce('invito');
  await expect(GestioneInvitoControl.inviaInvito(idLega, ' Luca.Bianchi@example.it '))
    .resolves.toEqual({ ok: true, dati: 'invito' });
  expect(invio).toHaveBeenCalledWith(idLega, 'luca.bianchi@example.it');
});

test('un non presidente non riceve l’elenco', async () => {
  jest.mocked(leggiInviti).mockRejectedValueOnce(new Error('presidente_richiesto'));
  await expect(GestioneInvitoControl.elencoInviti(idLega))
    .resolves.toEqual({ ok: false, errore: 'Solo il Presidente della lega può invitare utenti' });
});
