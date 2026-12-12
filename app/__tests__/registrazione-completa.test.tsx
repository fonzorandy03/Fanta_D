import { act, fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { accediConPassword, leggiProfiloAccesso } from '@/account/dao/accessoDao';
import { creaAccount } from '@/account/dao/registrazioneDao';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';
import AuthLayout from '@/app/(auth)/_layout';
import Login from '@/app/(auth)/login';
import Registrazione from '@/app/(auth)/registrazione';
import TabsLayout from '@/app/(tabs)/_layout';
import SceltaSquadra from '@/app/squadra-cuore';
import { SessioneProvider } from '@/hooks/use-sessione';
import { supabase } from '@/lib/supabase';

jest.mock('@/global.css', () => ({}));
jest.mock('@/account/dao/accessoDao', () => ({ accediConPassword: jest.fn(), leggiProfiloAccesso: jest.fn() }));
jest.mock('@/account/dao/registrazioneDao', () => ({ creaAccount: jest.fn() }));
jest.mock('@/account/dao/squadraCuoreDao', () => ({ leggiSquadraCuore: jest.fn(), leggiSquadre: jest.fn(), salvaSquadraCuore: jest.fn() }));
jest.mock('@/components/app-tabs', () => {
  const { Slot: SlotDiProva } = jest.requireActual<typeof import('expo-router')>('expo-router');
  return { __esModule: true, default: () => <SlotDiProva /> };
});
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { onAuthStateChange: jest.fn() } } }));

type Osserva = Parameters<typeof supabase.auth.onAuthStateChange>[0];
const utente = { id: 'nuovo-utente' };
const sessione = { user: utente } as NonNullable<Parameters<Osserva>[1]>;
let osserva: Osserva;
let squadraCuoreId: number | null;
let sessioneIniziale: typeof sessione | null;
const password = 'Esempio2026';
const email = 'nuovo@example.test';

const caricaClient = async () => ({ supabase });

function AppDiProva() {
  return <SessioneProvider caricaClient={caricaClient}><Slot /></SessioneProvider>;
}

function avvia(initialUrl = '/login') {
  return renderRouter({
    _layout: AppDiProva,
    '(auth)/_layout': AuthLayout,
    '(auth)/login': Login,
    '(auth)/registrazione': Registrazione,
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': () => <Text>Home di prova</Text>,
    'squadra-cuore': SceltaSquadra,
    utenti: () => <Text>Area amministrativa di prova</Text>,
  }, { initialUrl });
}

beforeEach(() => {
  jest.resetAllMocks();
  squadraCuoreId = null;
  sessioneIniziale = null;
  jest.mocked(supabase.auth.onAuthStateChange).mockImplementation((callback) => {
    osserva = callback;
    void callback('INITIAL_SESSION', sessioneIniziale);
    return { data: { subscription: { id: 'prova', callback, unsubscribe: jest.fn() } } };
  });
  jest.mocked(leggiProfiloAccesso).mockImplementation(async () => ({ tipo: 'standard', squadraCuoreId }));
  jest.mocked(leggiSquadre).mockResolvedValue([{ id: 11, nome: 'Solofra' }]);
  jest.mocked(leggiSquadraCuore).mockImplementation(async () => squadraCuoreId ?? undefined);
  jest.mocked(salvaSquadraCuore).mockImplementation(async (squadra) => { squadraCuoreId = squadra; });
});

async function compilaRegistrazione() {
  await fireEvent.press(await screen.findByText('Registrati'));
  for (const [label, value] of [
    ['Nome utente', 'utente_test'], ['Email', email], ['Password', password], ['Conferma password', password],
  ]) {
    await fireEvent.changeText(screen.getByLabelText(label), value);
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Continua' }));
}

async function accedi() {
  await fireEvent.changeText(await screen.findByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Accedi' }));
}

test('TC_1.1_10 e TC_1.5_2 Registrati apre il flusso reale, salva la squadra e arriva alla Home', async () => {
  jest.mocked(creaAccount).mockImplementation(async () => {
    await osserva('SIGNED_IN', sessione);
    return { session: sessione, user: sessione.user };
  });

  await avvia();
  await compilaRegistrazione();
  const squadra = await screen.findByRole('radio');
  await fireEvent.press(squadra);
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

  expect(await screen.findByText('Home di prova')).toBeTruthy();
  expect(creaAccount).toHaveBeenCalledWith({ nomeUtente: 'utente_test', email, password, confermaPassword: password });
  expect(salvaSquadraCuore).toHaveBeenCalledWith(11);
});

test('la conferma email consente di riprendere la registrazione dopo il login', async () => {
  jest.mocked(creaAccount).mockResolvedValue({ session: null, user: sessione.user });
  jest.mocked(accediConPassword).mockImplementation(async () => {
    await osserva('SIGNED_IN', sessione);
    return sessione;
  });

  await avvia();
  await compilaRegistrazione();
  await fireEvent.press(await screen.findByText('Vai all’accesso'));
  await accedi();
  expect(await screen.findByText('Passo 2 di 2: scegli la squadra da seguire')).toBeTruthy();
  expect(accediConPassword).toHaveBeenCalledWith(email, password);
});

test('TC_1.5_1 mostra l’errore senza selezione e permette di riprovare un salvataggio fallito', async () => {
  sessioneIniziale = sessione;
  jest.mocked(salvaSquadraCuore).mockRejectedValueOnce(new Error('salvataggio fallito'));
  await avvia('/squadra-cuore');

  await fireEvent.press(await screen.findByRole('button', { name: 'Salva' }));
  expect(await screen.findByText(/Seleziona una squadra del cuore dall.elenco/)).toBeTruthy();
  expect(salvaSquadraCuore).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('radio'));
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
  expect(await screen.findByText('Salvataggio non riuscito. Riprova più tardi.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
  expect(await screen.findByText('Home di prova')).toBeTruthy();
});

test.each([
  ['standard', 'Home di prova'],
  ['amministratore', 'Area amministrativa di prova'],
] as const)('un account %s con profilo configurato mantiene la destinazione', async (tipo, pagina) => {
  jest.mocked(leggiProfiloAccesso).mockResolvedValue({ tipo, squadraCuoreId: tipo === 'standard' ? 11 : null });
  await avvia();
  await screen.findByRole('button', { name: 'Accedi' });
  await act(async () => { await osserva('SIGNED_IN', sessione); });
  expect(await screen.findByText(pagina)).toBeTruthy();
  expect(leggiSquadre).not.toHaveBeenCalled();
});
