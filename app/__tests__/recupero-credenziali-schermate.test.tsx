import { fireEvent, render, screen } from '@testing-library/react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import NuovaPassword from '@/app/(auth)/nuova-password';
import RecuperoCredenziali from '@/app/(auth)/recupero-credenziali';
import { CONFERMA_RECUPERO, ERRORE_LINK_RECUPERO } from '@/account/control/RecuperoCredenzialiControl';
import { apriSessioneRecupero, inviaLinkRecupero, salvaNuovaPassword } from '@/account/dao/recuperoCredenzialiDao';

jest.mock('expo-router', () => ({
  Link: jest.fn(({ children }: { children: ReactNode }) => {
    const ReactNative = jest.requireActual<typeof import('react-native')>('react-native');
    return <ReactNative.Text>{children}</ReactNative.Text>;
  }),
  useLocalSearchParams: jest.fn(),
}));

jest.mock('@/account/dao/recuperoCredenzialiDao', () => ({
  apriSessioneRecupero: jest.fn(), inviaLinkRecupero: jest.fn(), salvaNuovaPassword: jest.fn(),
}));

const password = 'Esempio2026';
const email = 'mario@example.test';

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(Link).mockImplementation(({ children }) => <Text>{children}</Text>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

test('mostra l’errore email, poi la conferma generica dopo una richiesta valida', async () => {
  await render(<RecuperoCredenziali />);
  await fireEvent.press(screen.getByRole('button', { name: 'Richiedi link' }));
  expect(screen.getByRole('alert').props.children).toBe('Email in formato errato');
  expect(inviaLinkRecupero).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Email'), ' ' + email + ' ');
  await fireEvent.press(screen.getByRole('button', { name: 'Richiedi link' }));
  expect(await screen.findByText(CONFERMA_RECUPERO)).toBeTruthy();
  expect(inviaLinkRecupero).toHaveBeenCalledWith(email);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(jest.mocked(Link).mock.calls.some(([props]) => props.href === '/login')).toBe(true);
});

test('permette di riprovare dopo un errore temporaneo di invio', async () => {
  jest.mocked(inviaLinkRecupero).mockRejectedValueOnce(new Error('servizio non disponibile'));
  await render(<RecuperoCredenziali />);
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.press(screen.getByRole('button', { name: 'Richiedi link' }));
  expect(await screen.findByText('Impossibile inviare la richiesta. Riprova più tardi.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Richiedi link' }));
  expect(await screen.findByText(CONFERMA_RECUPERO)).toBeTruthy();
  expect(inviaLinkRecupero).toHaveBeenCalledTimes(2);
});

test.each([
  ['mancante', {}, false],
  ['rifiutato', { code: 'scaduto', sb_flow_id: 'flusso' }, true],
  ['ambiguo', { code: ['primo', 'secondo'] }, false],
] as const)('un link %s mostra il collegamento per richiederne un altro', async (_caso, parametri, chiamata) => {
  jest.mocked(useLocalSearchParams).mockReturnValue(parametri as Record<string, string | string[]>);
  jest.mocked(apriSessioneRecupero).mockRejectedValueOnce(new Error('link non valido'));
  await render(<NuovaPassword />);

  expect(await screen.findByText(ERRORE_LINK_RECUPERO)).toBeTruthy();
  expect(screen.queryByLabelText('Nuova password')).toBeNull();
  expect(apriSessioneRecupero).toHaveBeenCalledTimes(chiamata ? 1 : 0);
  expect(salvaNuovaPassword).not.toHaveBeenCalled();
  expect(jest.mocked(Link).mock.calls.some(([props]) => props.href === '/recupero-credenziali')).toBe(true);
});

test('il link valido apre il modulo e salva solo dopo una conferma corrispondente', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ code: 'codice', sb_flow_id: 'flusso' });
  await render(<NuovaPassword />);

  const campo = await screen.findByLabelText('Nuova password');
  expect(campo.props.secureTextEntry).toBe(true);
  expect(apriSessioneRecupero).toHaveBeenCalledWith('codice', 'flusso');
  await fireEvent.changeText(campo, password);
  await fireEvent.changeText(screen.getByLabelText('Conferma password'), 'Diversa2026');
  await fireEvent.press(screen.getByRole('button', { name: 'Salva password' }));
  expect(await screen.findByText('Le password non coincidono')).toBeTruthy();
  expect(salvaNuovaPassword).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Conferma password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Salva password' }));
  expect(await screen.findByText('Password aggiornata. Ora puoi accedere.')).toBeTruthy();
  expect(salvaNuovaPassword).toHaveBeenCalledTimes(1);
  expect(salvaNuovaPassword).toHaveBeenCalledWith(password);
  expect(screen.queryByLabelText('Nuova password')).toBeNull();
});

test('dopo un errore di salvataggio il modulo permette di riprovare', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ code: 'codice' });
  jest.mocked(salvaNuovaPassword).mockRejectedValueOnce(new Error('errore del servizio'));
  await render(<NuovaPassword />);
  await fireEvent.changeText(await screen.findByLabelText('Nuova password'), password);
  await fireEvent.changeText(screen.getByLabelText('Conferma password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Salva password' }));
  expect(await screen.findByText('Impossibile aggiornare la password. Riprova o richiedi un nuovo link.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Salva password' }));
  expect(await screen.findByText('Password aggiornata. Ora puoi accedere.')).toBeTruthy();
  expect(salvaNuovaPassword).toHaveBeenCalledTimes(2);
});
