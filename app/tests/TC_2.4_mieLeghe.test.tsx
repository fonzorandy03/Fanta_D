// US_FD_25: sezione "Leghe" (FD-RF-25, mockup FD-MU-6), lato GUI. Si simula solo
// ConsultazioneLegaControl. Risultati attesi da TCS §1.2.4 e TP §11.2.4.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { type ReactNode } from 'react';

import Leghe from '@/app/(tabs)/leghe';
import { iniziali } from '@/leghe/boundary/ElencoLegheBoundary';
import { ConsultazioneLegaControl, type LegaPartecipata } from '@/leghe/control/ConsultazioneLegaControl';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({
  Link: jest.fn(({ children }: { children: ReactNode }) => children),
  useIsFocused: () => true,
}));
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({
  ConsultazioneLegaControl: { consulta: jest.fn(), consultaMieLeghe: jest.fn() },
}));

const consulta = jest.mocked(ConsultazioneLegaControl.consultaMieLeghe);

const IRPINIA: LegaPartecipata = {
  id: 'b2400000-0000-4000-8000-000000000001',
  nome: 'Lega dell’Irpinia',
  girone: 'Girone G',
  partecipanti: 2,
  presidente: false,
};
const AMICI: LegaPartecipata = {
  id: 'b2400000-0000-4000-8000-000000000002',
  nome: 'Lega degli amici',
  girone: 'Girone G',
  partecipanti: 1,
  presidente: true,
};

const COMANDO_CREA = /Crea nuova lega/;

jest.setTimeout(15000);
beforeEach(() => jest.clearAllMocks());

test('TC_2.4_1 la sezione "Leghe" mostra esattamente le due leghe di luca_bianchi', async () => {
  consulta.mockResolvedValue({ ok: true, dati: [AMICI, IRPINIA] });

  await render(<Leghe />);

  expect(await screen.findByText('Lega dell’Irpinia')).toBeTruthy();
  expect(screen.getByText('Lega degli amici')).toBeTruthy();
  expect(screen.queryByText('Lega del Cilento')).toBeNull();
  // gli unici pulsanti sono il comando di creazione e le due leghe
  expect(screen.getAllByRole('button')).toHaveLength(3);
});

test('TC_2.4_2 senza leghe nessuna scheda, con il comando "Crea nuova lega"', async () => {
  consulta.mockResolvedValue({ ok: true, dati: [] });

  await render(<Leghe />);

  expect(await screen.findByRole('button', { name: COMANDO_CREA })).toBeTruthy();
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.queryByText('Riprova')).toBeNull();
  expect(consulta).toHaveBeenCalledTimes(1);
});

test('Extra: la scheda mostra iniziali, girone, partecipanti ed etichetta "Presidente"', async () => {
  consulta.mockResolvedValue({ ok: true, dati: [AMICI, IRPINIA] });

  await render(<Leghe />);

  expect(await screen.findByText('LI')).toBeTruthy();
  expect(screen.getByText('LA')).toBeTruthy();
  expect(screen.getByText('Girone G · 2 partecipanti')).toBeTruthy();
  expect(screen.getByText('Girone G · 1 partecipante')).toBeTruthy();
  // solo AMICI ha l'utente come Presidente
  expect(screen.getAllByText('Presidente')).toHaveLength(1);
});

test('Extra: le iniziali usano anche l’apostrofo come separatore', () => {
  expect(iniziali("Lega dell'Irpinia")).toBe('LI');
  expect(iniziali('Lega dell’Irpinia')).toBe('LI');
  expect(iniziali('Lega degli amici')).toBe('LA');
  expect(iniziali('Solofra')).toBe('S');
});

test('Extra: toccando una lega si apre /lega/[idLega]', async () => {
  consulta.mockResolvedValue({ ok: true, dati: [IRPINIA] });

  await render(<Leghe />);

  expect(await screen.findByText('Lega dell’Irpinia')).toBeTruthy();
  expect(jest.mocked(Link).mock.calls.at(-1)?.[0].href).toEqual({
    pathname: '/lega/[idLega]',
    params: { idLega: IRPINIA.id },
  });
});

test('Extra: errore di caricamento → messaggio e "Riprova" che rilegge l’elenco', async () => {
  consulta
    .mockResolvedValueOnce({ ok: false, errore: 'Impossibile caricare le leghe.' })
    .mockResolvedValueOnce({ ok: true, dati: [IRPINIA] });

  await render(<Leghe />);

  expect(await screen.findByText('Impossibile caricare le leghe.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Riprova'));

  expect(await screen.findByText('Lega dell’Irpinia')).toBeTruthy();
  expect(consulta).toHaveBeenCalledTimes(2);
});
