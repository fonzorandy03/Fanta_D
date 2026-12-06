// Sezione "Regolamento · Bonus e malus" del modulo "Crea nuova lega" (mockup
// FD-MU-7, card US_FD_11). Il Control è simulato: dai pulsanti non si arriva a
// un valore sbagliato, quindi l'errore sotto la voce si prova con il suo esito.
import { fireEvent, render, screen } from '@testing-library/react-native';

import FormCreazioneLegaBoundary from '@/leghe/boundary/FormCreazioneLegaBoundary';
import { CreazioneLegaControl } from '@/leghe/control/CreazioneLegaControl';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
}));
jest.mock('@/leghe/control/CreazioneLegaControl', () => ({
  CreazioneLegaControl: {
    creaLega: jest.fn(),
    elencoGironi: jest.fn(async () => ({ ok: true, gironi: [] })),
  },
}));

const crea = jest.mocked(CreazioneLegaControl.creaLega);
const valore = (voce: string) => screen.getByTestId(`valore-${voce}`);
const premi = (nome: string) => fireEvent.press(screen.getByRole('button', { name: nome }));

beforeEach(() => crea.mockReset());

test('parte dai valori predefiniti del mockup', async () => {
  await render(<FormCreazioneLegaBoundary />);

  expect(screen.getByText('REGOLAMENTO · BONUS E MALUS')).toBeTruthy();
  expect(valore('bonusGol')).toHaveTextContent('+3');
  expect(valore('malusAmmonizione')).toHaveTextContent('−0,5');
  expect(valore('bonusPronosticoEsatto')).toHaveTextContent('+5');
});

test('i pulsanti cambiano il valore di 0,5 e si spengono al limite', async () => {
  await render(<FormCreazioneLegaBoundary />);

  await premi('Aumenta Gol');
  await premi('Diminuisci Ammonizione');
  await premi('Diminuisci Pronostico esatto');

  expect(valore('bonusGol')).toHaveTextContent('+3,5');
  expect(valore('malusAmmonizione')).toHaveTextContent('−1');
  expect(valore('bonusPronosticoEsatto')).toHaveTextContent('+4,5');

  await premi('Aumenta Ammonizione');
  await premi('Aumenta Ammonizione');
  expect(valore('malusAmmonizione')).toHaveTextContent('0');
  expect(screen.getByRole('button', { name: 'Aumenta Ammonizione' })).toBeDisabled();
});

test('"Salva" passa al Control il regolamento mostrato', async () => {
  crea.mockResolvedValue({ ok: false });
  await render(<FormCreazioneLegaBoundary />);

  await fireEvent.changeText(screen.getByTestId('nomeLega'), 'Lega dell’Irpinia');
  await premi('Aumenta Gol');
  await premi('Salva');

  expect(crea.mock.calls[0][2]).toEqual({
    bonusGol: 3.5,
    malusAmmonizione: -0.5,
    bonusPronosticoEsatto: 5,
  });
});

test('un errore sul regolamento compare nella sezione e sparisce con un tocco', async () => {
  const messaggio = 'Il bonus gol deve essere compreso tra 0,5 e 6 ed essere multiplo di 0,5';
  crea.mockResolvedValue({ ok: false, bonusGol: messaggio });
  await render(<FormCreazioneLegaBoundary />);

  await fireEvent.changeText(screen.getByTestId('nomeLega'), 'Lega dell’Irpinia');
  await premi('Salva');
  expect(await screen.findByText(messaggio)).toBeTruthy();

  await premi('Aumenta Gol');
  expect(screen.queryByText(messaggio)).toBeNull();
});
