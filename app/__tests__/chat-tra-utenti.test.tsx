import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import ConversazioneBoundary from '@/chat/boundary/ConversazioneBoundary';
import { GestioneChatControl, unisciMessaggi } from '@/chat/control/GestioneChatControl';
import * as dao from '@/chat/dao/chatDao';

jest.mock('@/global.css', () => ({}));
jest.mock('@/chat/dao/chatDao', () => ({
  apriConversazione: jest.fn(), elencoConversazioni: jest.fn(), leggiConversazione: jest.fn(),
  leggiMessaggi: jest.fn(), inviaMessaggio: jest.fn(), osservaMessaggi: jest.fn(),
}));

const primo = { id: 1, autoreId: 'bruno', testo: 'Ciao Alice', dataInvio: '2026-12-06T16:00:00Z' };
const secondo = { ...primo, id: 2, autoreId: 'alice', testo: 'Ciao Bruno' };
const terzo = { ...primo, id: 3, testo: 'Messaggio dopo la riconnessione' };
let notifica: (messaggio: dao.Messaggio) => void;
let statoConnessione: (attiva: boolean) => void;
const annulla = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(dao.leggiConversazione).mockResolvedValue({
    id: 'chat', nomeUtente: 'bruno', dataAggiornamento: primo.dataInvio,
  });
  jest.mocked(dao.leggiMessaggi).mockResolvedValue({ messaggi: [primo], altri: false });
  jest.mocked(dao.osservaMessaggi).mockImplementation(async (_id, ricevi, stato) => {
    notifica = ricevi;
    statoConnessione = stato;
    return annulla;
  });
});

test('valida il nome utente e traduce il rifiuto del server', async () => {
  await expect(GestioneChatControl.apriConversazione('email@example.test')).resolves.toEqual({
    ok: false, errore: 'Inserisci un nome utente valido.',
  });
  expect(dao.apriConversazione).not.toHaveBeenCalled();
  jest.mocked(dao.apriConversazione).mockRejectedValue(new Error('chat_utente_non_trovato'));
  await expect(GestioneChatControl.apriConversazione(' bruno ')).resolves.toEqual({
    ok: false, errore: 'Nessun utente trovato con questo nome.',
  });
  expect(dao.apriConversazione).toHaveBeenCalledWith('bruno');
});

test('rifiuta il testo vuoto o troppo lungo', async () => {
  await expect(GestioneChatControl.inviaMessaggio('chat', '  ', 'chiave')).resolves.toEqual({
    ok: false, errore: 'Scrivi un messaggio.',
  });
  await expect(GestioneChatControl.inviaMessaggio('chat', 'x'.repeat(1001), 'chiave')).resolves.toEqual({
    ok: false, errore: 'Il messaggio non può superare 1000 caratteri.',
  });
  expect(dao.inviaMessaggio).not.toHaveBeenCalled();
});

test('ordina gli eventi e non duplica i messaggi letti dalla cronologia', () => {
  expect(unisciMessaggi([primo, secondo], [terzo, primo])).toEqual([terzo, secondo, primo]);
});

test('conserva il testo e la chiave di invio dopo un errore', async () => {
  jest.mocked(dao.inviaMessaggio).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(secondo);
  await render(<ConversazioneBoundary id="chat" utenteId="alice" onIndietro={jest.fn()} />);
  await screen.findByText(primo.testo);

  await fireEvent.changeText(screen.getByLabelText('Messaggio'), ' Ciao Bruno ');
  await fireEvent.press(screen.getByRole('button', { name: 'Invia' }));
  expect(await screen.findByText('Non è stato possibile inviare il messaggio. Riprova.')).toBeTruthy();
  expect(screen.getByDisplayValue(' Ciao Bruno ')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Invia' }));
  expect(await screen.findByText(secondo.testo)).toBeTruthy();
  const chiamate = jest.mocked(dao.inviaMessaggio).mock.calls;
  expect(chiamate).toHaveLength(2);
  expect(chiamate[0]).toEqual(chiamate[1]);
  await act(() => notifica(secondo));
  expect(screen.getAllByText(secondo.testo)).toHaveLength(1);
});

test('ricarica la cronologia dopo la riconnessione e chiude il canale', async () => {
  const view = await render(<ConversazioneBoundary id="chat" utenteId="alice" onIndietro={jest.fn()} />);
  await screen.findByText(primo.testo);
  await act(() => statoConnessione(false));
  expect(screen.getByText('Aggiornamenti in tempo reale interrotti.')).toBeTruthy();

  jest.mocked(dao.leggiMessaggi).mockResolvedValueOnce({ messaggi: [terzo, primo], altri: false });
  await act(() => statoConnessione(true));
  expect(await screen.findByText(terzo.testo)).toBeTruthy();
  expect(screen.queryByText('Aggiornamenti in tempo reale interrotti.')).toBeNull();

  await view.unmount();
  await waitFor(() => expect(annulla).toHaveBeenCalledTimes(1));
});

test('un dialogo non accessibile non mostra la cronologia né il campo di invio', async () => {
  jest.mocked(dao.leggiConversazione).mockResolvedValueOnce(null);
  await render(<ConversazioneBoundary id="chat" utenteId="estraneo" onIndietro={jest.fn()} />);
  expect(await screen.findByText('Questa chat non è disponibile.')).toBeTruthy();
  expect(dao.leggiMessaggi).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Messaggio')).toBeNull();
});
