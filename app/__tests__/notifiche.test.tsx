import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { CampanellaNotifiche } from '@/notifiche/boundary/CampanellaNotifiche';
import NotificaBoundary from '@/notifiche/boundary/NotificaBoundary';
import { GestioneNotificheControl } from '@/notifiche/control/GestioneNotificheControl';
import { aggiornaNotificaLetta, contaNotificheNonLette, leggiNotifiche } from '@/notifiche/dao/notificaDao';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({ Link: jest.fn(({ children }: { children: ReactNode }) => children) }));
jest.mock('@/notifiche/dao/notificaDao', () => ({
  aggiornaNotificaLetta: jest.fn(), contaNotificheNonLette: jest.fn(), leggiNotifiche: jest.fn(),
}));

const notifica = {
  id: 'notifica-prova',
  messaggio: 'Hai ricevuto un invito a una lega.',
  dataInvio: '2026-12-06T16:30:00Z',
  letta: false,
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(leggiNotifiche).mockResolvedValue({ notifiche: [notifica], altre: false });
  jest.mocked(contaNotificheNonLette).mockResolvedValue(0);
  jest.mocked(aggiornaNotificaLetta).mockResolvedValue(undefined);
});

test('la campanella mostra il pallino solo quando ci sono notifiche non lette', async () => {
  jest.mocked(contaNotificheNonLette).mockResolvedValueOnce(2);
  const prima = await render(<CampanellaNotifiche />);
  expect(await screen.findByLabelText('Notifiche, non lette: 2')).toBeTruthy();
  expect(screen.getByTestId('notifiche-non-lette')).toBeTruthy();
  await prima.unmount();

  await render(<CampanellaNotifiche />);
  expect(await screen.findByLabelText('Notifiche')).toBeTruthy();
  expect(screen.queryByTestId('notifiche-non-lette')).toBeNull();
});

test('aprire una notifica la segna come letta e lascia visibile il messaggio', async () => {
  await render(<NotificaBoundary onIndietro={jest.fn()} />);
  const riga = await screen.findByRole('button', { name: /Segna come letta/ });
  await fireEvent.press(riga);
  expect(aggiornaNotificaLetta).toHaveBeenCalledWith(notifica.id);
  expect(screen.queryByTestId('notifica-non-letta-notifica-prova')).toBeNull();
  expect(screen.getByText(notifica.messaggio)).toBeTruthy();
});

test('se il salvataggio fallisce, la notifica rimane non letta', async () => {
  jest.mocked(aggiornaNotificaLetta).mockRejectedValueOnce(new Error('errore'));
  await render(<NotificaBoundary onIndietro={jest.fn()} />);
  await fireEvent.press(await screen.findByRole('button', { name: /Segna come letta/ }));
  expect(await screen.findByText('Impossibile segnare la notifica come letta. Riprova.')).toBeTruthy();
  expect(screen.getByTestId('notifica-non-letta-notifica-prova')).toBeTruthy();
});

test('il caricamento mostra un errore e Riprova può mostrare la lista vuota', async () => {
  jest.mocked(leggiNotifiche).mockRejectedValueOnce(new Error('errore'));
  jest.mocked(leggiNotifiche).mockResolvedValueOnce({ notifiche: [], altre: false });
  await render(<NotificaBoundary onIndietro={jest.fn()} />);
  expect(await screen.findByText('Impossibile caricare le notifiche. Riprova.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));
  expect(await screen.findByText('Nessuna notifica.')).toBeTruthy();
});

test('Carica altre aggiunge la pagina successiva senza duplicare le notifiche', async () => {
  jest.mocked(leggiNotifiche).mockResolvedValueOnce({ notifiche: [notifica], altre: true });
  const seconda = { ...notifica, id: 'seconda', messaggio: 'Punteggi pubblicati.' };
  jest.mocked(leggiNotifiche).mockResolvedValueOnce({ notifiche: [notifica, seconda], altre: false });
  await render(<NotificaBoundary onIndietro={jest.fn()} />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Carica altre' }));
  expect(await screen.findByText(seconda.messaggio)).toBeTruthy();
  expect(screen.getAllByText(notifica.messaggio)).toHaveLength(1);
  expect(leggiNotifiche).toHaveBeenLastCalledWith(1);
});

test('il Control comunica il fallimento del conteggio', async () => {
  jest.mocked(contaNotificheNonLette).mockRejectedValueOnce(new Error('errore'));
  await expect(GestioneNotificheControl.contaNonLette()).resolves.toMatchObject({ ok: false });
});
