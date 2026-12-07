import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import GestioneUtentiBoundary from '@/admin/boundary/GestioneUtentiBoundary';
import { eliminaUtente, leggiUtenti } from '@/admin/dao/utentiDao';

jest.mock('@/global.css', () => ({}));
jest.mock('@/admin/dao/utentiDao', () => ({ eliminaUtente: jest.fn(), leggiUtenti: jest.fn() }));

const mario = {
  id: 'mario', nomeUtente: 'mario.rossi', tipoAccount: 'standard', dataRegistrazione: '2026-12-06T12:00:00Z',
} as const;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiUtenti).mockResolvedValue({ utenti: [mario], altre: false });
});

async function apriConferma() {
  await render(
    <SafeAreaProvider initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
    }}>
      <GestioneUtentiBoundary />
    </SafeAreaProvider>,
  );
  await fireEvent.press(await screen.findByRole('button', { name: 'Elimina utente mario.rossi' }));
  expect(screen.getByText('Eliminare mario.rossi?')).toBeTruthy();
}

test('annullare la conferma non invia la richiesta', async () => {
  await apriConferma();
  await fireEvent.press(screen.getByTestId('conferma-annulla'));
  expect(eliminaUtente).not.toHaveBeenCalled();
  expect(screen.queryByText('Eliminare mario.rossi?')).toBeNull();
  expect(screen.getByText(mario.nomeUtente)).toBeTruthy();
});

test('la conferma elimina il profilo selezionato e ricarica la prima pagina', async () => {
  jest.mocked(leggiUtenti)
    .mockResolvedValueOnce({ utenti: [mario], altre: true })
    .mockResolvedValueOnce({ utenti: [], altre: false });
  await apriConferma();
  await fireEvent.press(screen.getByTestId('conferma-azione'));

  expect(eliminaUtente).toHaveBeenCalledTimes(1);
  expect(eliminaUtente).toHaveBeenCalledWith(mario.id);
  expect(await screen.findByText('Utente eliminato.')).toBeTruthy();
  expect(await screen.findByText('Nessun utente registrato.')).toBeTruthy();
  expect(screen.queryByText(mario.nomeUtente)).toBeNull();
  expect(jest.mocked(leggiUtenti).mock.calls).toEqual([[0], [0]]);
});

test.each([
  ['utente_presidente', 'Impossibile eliminare un utente che è presidente di una lega.'],
  ['account_proprio', 'Non puoi eliminare il tuo account amministratore.'],
  ['errore_generico', 'Non è stato possibile eliminare l’utente.'],
])('mantiene aperta la conferma se il server restituisce %s', async (codice, messaggio) => {
  jest.mocked(eliminaUtente).mockRejectedValue(new Error(codice));
  await apriConferma();
  await fireEvent.press(screen.getByTestId('conferma-azione'));

  expect(await screen.findByText(messaggio)).toBeTruthy();
  expect(screen.getByText('Eliminare mario.rossi?')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('conferma-annulla'));
  await waitFor(() => expect(screen.getByText(mario.nomeUtente)).toBeTruthy());
  expect(leggiUtenti).toHaveBeenCalledTimes(1);
});
