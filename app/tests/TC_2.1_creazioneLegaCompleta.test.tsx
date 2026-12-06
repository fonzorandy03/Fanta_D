// Creazione della lega dal modulo, fino all'apertura della nuova lega (UC-FD-01,
// card US_FD_03): TC_2.1_10 con regolamento, girone e passo 6. Control e
// validazioni sono veri, il DAO è simulato (Test Plan, sezione 6.3). Che lega,
// regolamento e Presidente si salvino davvero lo verifica
// supabase/tests/database/15_creazione_lega.test.sql.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import FormCreazioneLegaBoundary from '@/leghe/boundary/FormCreazioneLegaBoundary';
import { creaLega, leggiGironi } from '@/leghe/dao/legaDao';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
}));
jest.mock('@/leghe/dao/legaDao', () => ({ creaLega: jest.fn(), leggiGironi: jest.fn() }));

const dao = jest.mocked(creaLega);
const replace = jest.mocked(router.replace);
const ID_LEGA = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';
const GIRONE_G = { id: 3, nome: 'Girone G' };

const premi = (nome: string) => fireEvent.press(screen.getByRole('button', { name: nome }));

// il modulo compilato con i valori di TC_2.1_10
async function compila() {
  await render(<FormCreazioneLegaBoundary />);
  await fireEvent.changeText(screen.getByTestId('nomeLega'), 'Lega dell’Irpinia');
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Girone di Serie D di riferimento' }),
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'Girone G' }));
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiGironi).mockResolvedValue([GIRONE_G]);
});

it('TC_2.1_10 tutto valido → lega salvata con regolamento e Girone G, poi la sua pagina', async () => {
  dao.mockResolvedValue(ID_LEGA);
  await compila();

  await premi('Salva');

  expect(dao).toHaveBeenCalledTimes(1);
  expect(dao).toHaveBeenCalledWith('Lega dell’Irpinia', GIRONE_G.id, {
    bonusGol: 3,
    malusAmmonizione: -0.5,
    bonusPronosticoEsatto: 5,
  });
  expect(replace).toHaveBeenCalledWith({
    pathname: '/lega/[idLega]',
    params: { idLega: ID_LEGA },
  });
});

it('i valori cambiati con i pulsanti sono quelli salvati', async () => {
  dao.mockResolvedValue(ID_LEGA);
  await compila();

  await premi('Aumenta Gol');
  await premi('Diminuisci Ammonizione');
  await premi('Aumenta Pronostico esatto');
  await premi('Salva');

  expect(dao).toHaveBeenCalledWith('Lega dell’Irpinia', GIRONE_G.id, {
    bonusGol: 3.5,
    malusAmmonizione: -1,
    bonusPronosticoEsatto: 5.5,
  });
});

it('durante il salvataggio "Salva" è disattivato, per non creare due leghe', async () => {
  let completa: (id: string) => void = () => {};
  dao.mockReturnValue(
    new Promise((risolvi) => {
      completa = risolvi;
    }),
  );
  await compila();
  const salva = screen.getByRole('button', { name: 'Salva' });

  // il primo tocco finisce solo quando il DAO risponde: non si attende subito
  const primoTocco = fireEvent.press(salva);
  await waitFor(() => expect(salva).toBeDisabled());
  expect(dao).toHaveBeenCalledTimes(1);
  await act(async () => completa(ID_LEGA));
  await primoTocco;
  expect(replace).toHaveBeenCalledTimes(1);
});

it('5.a salvataggio non riuscito → messaggio, poi la home', async () => {
  const avviso = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  dao.mockRejectedValue(new Error('rete assente'));
  await compila();

  await premi('Salva');

  expect(avviso.mock.calls[0][0]).toBe('Salvataggio non riuscito. Riprova più tardi.');
  expect(replace).not.toHaveBeenCalled();
  avviso.mock.calls[0][2]?.[0].onPress?.();
  expect(replace).toHaveBeenCalledWith('/');
});
