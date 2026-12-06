import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import AdminLayout from '@/app/(admin)/_layout';
import AuthLayout from '@/app/(auth)/_layout';
import AccessoRoutes from '@/components/accesso-routes';
import { useSessione } from '@/hooks/use-sessione';

let mockSegmento = 'login';

jest.mock('@/global.css', () => ({}));
jest.mock('@/hooks/use-sessione', () => ({ useSessione: jest.fn() }));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: import('react').ReactNode }) => children,
  usePathname: () => '/utenti',
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{href}</Text>;
  },
  Slot: () => {
    if (mockSegmento === 'registrazione') {
      const { Text } = jest.requireActual('react-native');
      return <Text>Passo 2 di 2</Text>;
    }
    const { default: Utenti } = jest.requireActual('@/app/(admin)/utenti');
    return <Utenti />;
  },
  useSegments: () => ['(auth)', mockSegmento],
}));

const riprova = jest.fn();
type Stato = ReturnType<typeof useSessione>['stato'];

function usaStato(stato: Stato) {
  jest.mocked(useSessione).mockReturnValue({ stato, riprova });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSegmento = 'login';
});
jest.setTimeout(15000);

test('TC_1.2_5 l’Amministratore vede la pagina Utenti', async () => {
  usaStato('amministratore');
  await render(<AdminLayout />);
  expect(screen.getByRole('header', { name: 'Utenti' })).toBeTruthy();
});

test.each([
  ['standard', '/'],
  ['ospite', '/login'],
] as const)('TC_1.2_5 l’area amministrativa reindirizza lo stato %s a %s', async (stato, destinazione) => {
  usaStato(stato);
  await render(<AdminLayout />);
  expect(screen.getByText(destinazione)).toBeTruthy();
  expect(screen.queryByRole('header', { name: 'Utenti' })).toBeNull();
});

test('TC_1.2_6 dopo il login un account standard va alla Home', async () => {
  usaStato('standard');
  await render(<AuthLayout />);
  expect(screen.getByText('/')).toBeTruthy();
  expect(screen.queryByText('/utenti')).toBeNull();
});

test('TC_1.2_5 durante la verifica appare l’indicatore', async () => {
  usaStato('caricamento');
  await render(<AdminLayout />);
  expect(screen.getByLabelText('Verifica dell’account')).toBeTruthy();
  expect(screen.queryByRole('header', { name: 'Utenti' })).toBeNull();
});

test('TC_1.2_5 un errore chiude l’accesso e consente di riprovare', async () => {
  usaStato('errore');
  const accesso: ComponentProps<typeof AccessoRoutes>['accesso'] = 'amministratore';
  await render(<AccessoRoutes accesso={accesso} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Impossibile verificare il tipo di account.');
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));
  expect(riprova).toHaveBeenCalledTimes(1);
});

test('TC_1.2_5 al login un Amministratore viene reindirizzato a Utenti', async () => {
  usaStato('amministratore');
  await render(<AuthLayout />);
  expect(screen.getByText('/utenti')).toBeTruthy();
});

test('la protezione del login lascia proseguire il secondo passo di registrazione', async () => {
  mockSegmento = 'registrazione';
  usaStato('standard');
  await render(<AuthLayout />);
  expect(screen.getByText('Passo 2 di 2')).toBeTruthy();
});
