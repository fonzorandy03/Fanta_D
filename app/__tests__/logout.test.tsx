import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import { terminaSessione } from '@/account/dao/uscitaDao';
import { leggiProfiloAccesso } from '@/account/dao/accessoDao';
import TabsLayout from '@/app/(tabs)/_layout';
import { SessioneProvider } from '@/hooks/use-sessione';
import { supabase } from '@/lib/supabase';

jest.mock('@/global.css', () => ({}));
jest.mock('@/account/dao/accessoDao', () => ({ leggiProfiloAccesso: jest.fn() }));
jest.mock('@/account/dao/uscitaDao', () => ({ terminaSessione: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { onAuthStateChange: jest.fn() } } }));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: import('react').ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => {
    const { Text: Testo } = jest.requireActual('react-native');
    return <Testo>{href}</Testo>;
  },
}));

jest.mock('@/components/app-tabs', () => ({
  __esModule: true,
  default: () => {
    const Profilo = jest.requireActual('@/account/boundary/ProfiloBoundary').default;
    const { Pressable, Text: Testo } = jest.requireActual('react-native');
    const { useLegaCorrente } = jest.requireActual('@/hooks/use-lega-corrente');
    const { idLega, impostaLega } = useLegaCorrente();
    return (
      <>
        <Testo>Leghe</Testo>
        <Pressable accessibilityRole="button" onPress={() => impostaLega('lega-7')}>
          <Testo>Seleziona lega</Testo>
        </Pressable>
        <Testo>{idLega === null ? 'Nessuna lega selezionata' : 'Lega selezionata'}</Testo>
        <Profilo />
      </>
    );
  },
}));

type Osserva = Parameters<typeof supabase.auth.onAuthStateChange>[0];
let aggiorna: Osserva;
const caricaClient = async () => ({ supabase });
const account = { user: { id: 'utente-prova' } } as NonNullable<Parameters<Osserva>[1]>;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiProfiloAccesso).mockResolvedValue({ tipo: 'standard', squadraCuoreId: 7 });
  jest.mocked(supabase.auth.onAuthStateChange).mockImplementation((callback) => {
    aggiorna = callback;
    return { data: { subscription: { id: 'test', callback, unsubscribe: jest.fn() } } };
  });
});

jest.setTimeout(15000);

test('TC_1.3_1 il Control termina la sessione', async () => {
  jest.mocked(terminaSessione).mockResolvedValueOnce(undefined);
  await expect(AutenticazioneControl.esci()).resolves.toEqual({ ok: true, dati: undefined });
  expect(terminaSessione).toHaveBeenCalledTimes(1);
});

test('TC_1.3_1 il pulsante Logout porta alla schermata di accesso', async () => {
  jest.mocked(terminaSessione).mockImplementationOnce(async () => { await aggiorna('SIGNED_OUT', null); });
  await render(<SessioneProvider caricaClient={caricaClient}><TabsLayout /></SessioneProvider>);
  await waitFor(() => expect(supabase.auth.onAuthStateChange).toHaveBeenCalledTimes(1));
  await act(async () => { await aggiorna('INITIAL_SESSION', account); });
  await fireEvent.press(await screen.findByRole('button', { name: 'Logout' }));
  expect(terminaSessione).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('/login')).toBeTruthy();
});

test('TC_1.3_2 senza sessione le schede e i dati dell’account spariscono', async () => {
  await render(<SessioneProvider caricaClient={caricaClient}><TabsLayout /></SessioneProvider>);
  await waitFor(() => expect(supabase.auth.onAuthStateChange).toHaveBeenCalledTimes(1));
  await act(async () => { await aggiorna('INITIAL_SESSION', account); });
  expect(await screen.findByText('Leghe')).toBeTruthy();
  expect(screen.getByText('Profilo')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Seleziona lega' }));
  expect(screen.getByText('Lega selezionata')).toBeTruthy();
  await act(async () => { await aggiorna('SIGNED_OUT', null); });
  expect(await screen.findByText('/login')).toBeTruthy();
  expect(screen.queryByText('Leghe')).toBeNull();
  expect(screen.queryByText('Profilo')).toBeNull();
  await act(async () => { await aggiorna('SIGNED_IN', account); });
  expect(await screen.findByText('Nessuna lega selezionata')).toBeTruthy();
});
