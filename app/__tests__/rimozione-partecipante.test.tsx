import { fireEvent, render, screen } from '@testing-library/react-native';

import ElencoPartecipantiBoundary from '@/leghe/boundary/ElencoPartecipantiBoundary';
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';
import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import { eliminaPartecipante, leggiPartecipantiLega, verificaRimozionePartecipante } from '@/leghe/dao/partecipazioneDao';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ idLega: 'irpinia' }),
}));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({ ConsultazioneLegaControl: { consulta: jest.fn() } }));
jest.mock('@/leghe/control/GestioneInvitoControl', () => ({ GestioneInvitoControl: { elencoRichieste: jest.fn() } }));
jest.mock('@/leghe/dao/partecipazioneDao', () => ({
  eliminaPartecipante: jest.fn(),
  leggiPartecipantiLega: jest.fn(),
  verificaRimozionePartecipante: jest.fn(),
}));

const presidente = {
  id: 'presidente', utenteId: 'mario', nomeUtente: 'mario.rossi92', ruolo: 'presidente',
} as const;
const luca = {
  id: 'partecipazione-luca', utenteId: 'luca', nomeUtente: 'luca_bianchi', ruolo: 'fanta_allenatore',
} as const;
const anna = {
  id: 'partecipazione-anna', utenteId: 'anna', nomeUtente: 'anna.verdi', ruolo: 'fanta_allenatore',
} as const;
const domanda = 'Rimuovere luca_bianchi dalla lega?';

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(ConsultazioneLegaControl.consulta).mockResolvedValue({
    ok: true, dati: [{ id: 'irpinia', nome: 'Lega dell’Irpinia', presidente: true }],
  });
  jest.mocked(GestioneInvitoControl.elencoRichieste).mockResolvedValue({ ok: true, dati: [] });
  jest.mocked(leggiPartecipantiLega).mockResolvedValue([presidente, luca, anna]);
  jest.mocked(verificaRimozionePartecipante).mockResolvedValue(true);
});

async function apriConferma() {
  await render(<ElencoPartecipantiBoundary />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Rimuovi luca_bianchi' }));
  expect(await screen.findByText(domanda)).toBeTruthy();
}

test('TC_2.3_1 blocca la rimozione prima della conferma se la partecipazione non esiste più', async () => {
  const giulia = { ...luca, id: 'partecipazione-giulia', utenteId: 'giulia', nomeUtente: 'giulia.neri' };
  jest.mocked(leggiPartecipantiLega).mockResolvedValue([presidente, giulia, anna]);
  jest.mocked(verificaRimozionePartecipante).mockResolvedValue(false);
  await render(<ElencoPartecipantiBoundary />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Rimuovi giulia.neri' }));
  expect(await screen.findByText('Il partecipante non è più disponibile per la rimozione.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Conferma' })).toBeNull();
  expect(screen.queryByText('giulia.neri')).toBeNull();
  expect(screen.getByText('anna.verdi')).toBeTruthy();
  expect(verificaRimozionePartecipante).toHaveBeenCalledWith('irpinia', giulia.id);
  expect(eliminaPartecipante).not.toHaveBeenCalled();
});

test('TC_2.3_2 il Presidente è identificato e non ha il comando Rimuovi', async () => {
  await render(<ElencoPartecipantiBoundary />);
  expect(await screen.findByText('mario.rossi92')).toBeTruthy();
  expect(screen.getByLabelText('Ruolo: Presidente')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Rimuovi mario.rossi92' })).toBeNull();
  expect(eliminaPartecipante).not.toHaveBeenCalled();
});

test('TC_2.3_3 Annulla chiude la finestra e conserva il partecipante', async () => {
  await apriConferma();
  await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));
  expect(screen.queryByText(domanda)).toBeNull();
  expect(screen.getByText('luca_bianchi')).toBeTruthy();
  expect(eliminaPartecipante).not.toHaveBeenCalled();
});

test('TC_2.3_4 Conferma rimuove il partecipante selezionato e conserva gli altri', async () => {
  await apriConferma();
  await fireEvent.press(screen.getByRole('button', { name: 'Conferma' }));
  expect(eliminaPartecipante).toHaveBeenCalledTimes(1);
  expect(eliminaPartecipante).toHaveBeenCalledWith('irpinia', luca.id);
  expect(screen.queryByText(domanda)).toBeNull();
  expect(screen.queryByText('luca_bianchi')).toBeNull();
  expect(screen.getByText('anna.verdi')).toBeTruthy();
});

test('TC_2.3_5 mostra il fallimento nel foglio e consente di riprovare', async () => {
  jest.mocked(eliminaPartecipante).mockRejectedValueOnce(new Error('salvataggio fallito'));
  await apriConferma();

  await fireEvent.press(screen.getByRole('button', { name: 'Conferma' }));
  expect(await screen.findByText('Impossibile rimuovere il partecipante. Riprova più tardi.')).toBeTruthy();
  expect(screen.getByText(domanda)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));
  expect(screen.getByText('luca_bianchi')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Rimuovi luca_bianchi' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Conferma' }));
  expect(screen.queryByText('luca_bianchi')).toBeNull();
  expect(eliminaPartecipante).toHaveBeenCalledTimes(2);
});
