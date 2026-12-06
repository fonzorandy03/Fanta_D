// Schermata dell'aggiornamento del listone (US_FD_28).
// Questi test NON derivano dalla TCS, che non ha test case per FD-RF-28: sono
// ricavati dal requisito FD-RF-28 e dalla descrizione dell'Amministratore di
// Sistema nel RAD (gestione del listone, aggiunta nuovi acquisti).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import AggiornamentoListoneBoundary from '@/dati-sportivi/boundary/AggiornamentoListoneBoundary';
import { aggiornaListone } from '@/dati-sportivi/dao/listoneDao';
import { MESSAGGI_LISTONE } from '@/dati-sportivi/validazione/listone';

jest.mock('@/dati-sportivi/dao/listoneDao', () => ({ aggiornaListone: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const aggiorna = jest.mocked(aggiornaListone);

const LISTONE = 'Mario;Rossi;attaccante;Virtus Valle\nLuca;Bianchi;portiere;Sporting Gargano';

async function incollaEPremi(testo: string) {
  await render(<AggiornamentoListoneBoundary />);
  await fireEvent.changeText(screen.getByLabelText('Listone ufficiale'), testo);
  await fireEvent.press(screen.getByRole('button', { name: 'Aggiorna listone' }));
}

beforeEach(() => jest.resetAllMocks());

it('chiede conferma e mostra il riepilogo dell’aggiornamento', async () => {
  aggiorna.mockResolvedValue({ aggiunti: 1, aggiornati: 1, invariati: 0 });
  await incollaEPremi(LISTONE);

  expect(screen.getByText('Aggiornare il listone?')).toBeOnTheScreen();
  expect(screen.getByText(/Il listone contiene 2 calciatori/)).toBeOnTheScreen();
  expect(aggiorna).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Aggiorna' }));

  expect(await screen.findByText('Listone aggiornato: 1 aggiunti, 1 aggiornati, 0 invariati')).toBeOnTheScreen();
  expect(aggiorna).toHaveBeenCalledWith([
    { riga: 1, nome: 'Mario', cognome: 'Rossi', ruolo: 'attaccante', squadra: 'Virtus Valle' },
    { riga: 2, nome: 'Luca', cognome: 'Bianchi', ruolo: 'portiere', squadra: 'Sporting Gargano' },
  ]);
  await waitFor(() => expect(screen.queryByText('Aggiornare il listone?')).not.toBeOnTheScreen());
});

it('con una riga non valida mostra l’errore sotto il campo e non chiede conferma', async () => {
  await incollaEPremi('Mario;Rossi;ala;Virtus Valle');

  expect(screen.getByText(MESSAGGI_LISTONE.ruolo(1))).toBeOnTheScreen();
  expect(screen.queryByText('Aggiornare il listone?')).not.toBeOnTheScreen();
  expect(aggiorna).not.toHaveBeenCalled();
});

it('annulla chiude la conferma senza aggiornare', async () => {
  await incollaEPremi(LISTONE);
  await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));

  await waitFor(() => expect(screen.queryByText('Aggiornare il listone?')).not.toBeOnTheScreen());
  expect(aggiorna).not.toHaveBeenCalled();
});

it('una squadra inesistente, rifiutata dal database, va sotto il campo', async () => {
  aggiorna.mockRejectedValue({ code: '22023', message: 'Riga 2: la squadra «Sporting Gargano» non esiste' });
  await incollaEPremi(LISTONE);
  await fireEvent.press(screen.getByRole('button', { name: 'Aggiorna' }));

  expect(await screen.findByText('Riga 2: la squadra «Sporting Gargano» non esiste')).toBeOnTheScreen();
  await waitFor(() => expect(screen.queryByText('Aggiornare il listone?')).not.toBeOnTheScreen());
});

it('se l’aggiornamento non riesce lo dice nella conferma e permette di riprovare', async () => {
  aggiorna.mockRejectedValueOnce(new Error('rete'));
  aggiorna.mockResolvedValueOnce({ aggiunti: 2, aggiornati: 0, invariati: 0 });
  await incollaEPremi(LISTONE);
  await fireEvent.press(screen.getByRole('button', { name: 'Aggiorna' }));

  expect(await screen.findByText(MESSAGGI_LISTONE.nonRiuscito)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await screen.findByText('Listone aggiornato: 2 aggiunti, 0 aggiornati, 0 invariati')).toBeOnTheScreen();
  expect(aggiorna).toHaveBeenCalledTimes(2);
});
