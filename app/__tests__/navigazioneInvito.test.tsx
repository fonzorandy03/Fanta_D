import { render, screen } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { type ReactNode } from 'react';

import ElencoLegheBoundary from '@/leghe/boundary/ElencoLegheBoundary';
import PaginaLegaBoundary from '@/leghe/boundary/PaginaLegaBoundary';
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';

jest.mock('@/global.css', () => ({}));

jest.mock('expo-router', () => ({
  Link: jest.fn(({ children }: { children: ReactNode }) => children),
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ idLega: 'lega-test' }),
}));
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({
  ConsultazioneLegaControl: { consulta: jest.fn(), consultaMieLeghe: jest.fn() },
}));

const lega = { id: 'lega-test', nome: 'Lega Test', presidente: true };

jest.setTimeout(15000);
beforeEach(() => jest.clearAllMocks());

test('il nome della lega apre la sua pagina', async () => {
  jest.mocked(ConsultazioneLegaControl.consultaMieLeghe).mockResolvedValue({
    ok: true,
    dati: [{ ...lega, girone: 'Girone G', partecipanti: 1 }],
  });
  await render(<ElencoLegheBoundary />);

  expect(await screen.findByText(lega.nome)).toBeTruthy();
  expect(jest.mocked(Link).mock.calls.at(-1)?.[0].href).toEqual({
    pathname: '/lega/[idLega]',
    params: { idLega: lega.id },
  });
});

test('la pagina della lega collega il Presidente al form di invito', async () => {
  jest.mocked(ConsultazioneLegaControl.consulta).mockResolvedValue({ ok: true, dati: [lega] });
  await render(<PaginaLegaBoundary />);

  expect(await screen.findByText('Invita utenti')).toBeTruthy();
  expect(ConsultazioneLegaControl.consulta).toHaveBeenCalledWith(lega.id);
  expect(jest.mocked(Link).mock.calls.map(([proprieta]) => proprieta.href)).toContainEqual({
    pathname: '/lega/[idLega]/invita',
    params: { idLega: lega.id },
  });
});

test('la pagina della lega non mostra il collegamento a un fanta-allenatore', async () => {
  jest.mocked(ConsultazioneLegaControl.consulta).mockResolvedValue({
    ok: true,
    dati: [{ ...lega, presidente: false }],
  });
  await render(<PaginaLegaBoundary />);

  expect(await screen.findByText(lega.nome)).toBeTruthy();
  expect(screen.queryByText('Invita utenti')).toBeNull();
});
