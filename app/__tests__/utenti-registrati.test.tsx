import { fireEvent, render, screen } from '@testing-library/react-native';

import GestioneUtentiBoundary from '@/admin/boundary/GestioneUtentiBoundary';
import { GestioneUtentiControl } from '@/admin/control/GestioneUtentiControl';
import { leggiUtenti } from '@/admin/dao/utentiDao';

jest.mock('@/global.css', () => ({}));
jest.mock('@/admin/dao/utentiDao', () => ({ leggiUtenti: jest.fn() }));

const primo = {
  id: 'mario', nomeUtente: 'mario.rossi', tipoAccount: 'amministratore', dataRegistrazione: '2026-12-06T12:00:00Z',
} as const;
const secondo = {
  id: 'luca', nomeUtente: 'luca_bianchi', tipoAccount: 'standard', dataRegistrazione: '2026-12-05T12:00:00Z',
} as const;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiUtenti).mockResolvedValue({ utenti: [primo], altre: false });
});

test('mostra il nome, il tipo di account e la data di registrazione', async () => {
  await render(<GestioneUtentiBoundary />);
  expect(screen.getByRole('header', { name: 'Utenti' })).toBeTruthy();
  expect(await screen.findByText('mario.rossi')).toBeTruthy();
  expect(screen.getByText('Amministratore')).toBeTruthy();
  expect(screen.getByText(/Registrazione: 6 dic/)).toBeTruthy();
});

test('mostra lo stato vuoto quando non ci sono utenti', async () => {
  jest.mocked(leggiUtenti).mockResolvedValueOnce({ utenti: [], altre: false });
  await render(<GestioneUtentiBoundary />);
  expect(await screen.findByText('Nessun utente registrato.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Carica altri utenti' })).toBeNull();
});

test('un errore nella seconda pagina preserva i risultati e Riprova carica la stessa pagina', async () => {
  jest.mocked(leggiUtenti)
    .mockResolvedValueOnce({ utenti: [primo], altre: true })
    .mockRejectedValueOnce(new Error('errore'))
    .mockResolvedValueOnce({ utenti: [primo, secondo], altre: false });

  await render(<GestioneUtentiBoundary />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Carica altri utenti' }));
  expect(await screen.findByText('Impossibile caricare gli utenti registrati. Riprova.')).toBeTruthy();
  expect(screen.getByText(primo.nomeUtente)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));
  expect(await screen.findByText(secondo.nomeUtente)).toBeTruthy();
  expect(screen.getByText('Utente standard')).toBeTruthy();
  expect(screen.getAllByText(primo.nomeUtente)).toHaveLength(1);
  expect(jest.mocked(leggiUtenti).mock.calls).toEqual([[0], [1], [1]]);
});

test('il Control espone un errore leggibile se la lettura fallisce', async () => {
  jest.mocked(leggiUtenti).mockRejectedValueOnce(new Error('errore tecnico'));
  await expect(GestioneUtentiControl.elencoUtenti()).resolves.toEqual({
    ok: false, errore: 'Impossibile caricare gli utenti registrati. Riprova.',
  });
});
