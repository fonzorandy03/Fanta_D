import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';
import { leggiClassifica, type ClassificaDiLega } from '@/punteggi/dao/classificaDao';
import { modificaPunti } from '@/punteggi/dao/modificaPuntiDao';
import { MESSAGGI_MODIFICA } from '@/punteggi/validazione/modificaPunti';

jest.mock('@/punteggi/dao/classificaDao', () => ({ leggiClassifica: jest.fn() }));
jest.mock('@/punteggi/dao/modificaPuntiDao', () => ({ modificaPunti: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiClassifica);
const salva = jest.mocked(modificaPunti);

const riga = (posizione: number, partecipante: string, puntiTotali: number, sonoIo = false) => ({
  posizione,
  utenteId: `id-${partecipante}`,
  partecipante,
  nomeSquadra: null,
  puntiTotali,
  sonoIo,
});

// Pre-condizione dei TC_4.2: il Presidente mario.rossi92 vede la classifica
// della "Lega dell'Irpinia", in cui luca_bianchi ha 168,5 punti
const PRIMA: ClassificaDiLega = {
  lega: 'Lega dell’Irpinia',
  ultimaGiornata: 12,
  dataAggiornamento: '2026-11-30T17:00:00+00:00',
  presidente: true,
  righe: [
    riga(1, 'luca_bianchi', 168.5),
    riga(2, 'anna.verdi', 161),
    riga(3, 'mario.rossi92', 154.5, true),
  ],
};

const DOPO: ClassificaDiLega = {
  ...PRIMA,
  righe: [riga(1, 'luca_bianchi', 170.5), riga(2, 'anna.verdi', 161), riga(3, 'mario.rossi92', 154.5, true)],
};

async function apriFormDiLuca() {
  await render(<ClassificaDiLegaBoundary idLega="lega-1" />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Modifica i punti di luca_bianchi' }));
}

async function inserisciEConferma(valore: string) {
  await fireEvent.changeText(screen.getByLabelText('Punteggio totale'), valore);
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
}

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(PRIMA);
});

it('il form si apre con il valore attuale nel campo', async () => {
  await apriFormDiLuca();

  expect(screen.getByText('Modifica manuale dei punti')).toBeTruthy();
  expect(screen.getByText('Fanta-Allenatore: luca_bianchi')).toBeTruthy();
  expect(screen.getByLabelText('Punteggio totale').props.value).toBe('168,5');
});

it('TC_4.2_1 campo vuoto: non salva e mostra “Inserisci un valore per i punti”', async () => {
  await apriFormDiLuca();
  await inserisciEConferma('');

  expect(await screen.findByText('Inserisci un valore per i punti')).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
});

it('TC_4.2_2 170,3: non salva e mostra il messaggio sui decimali', async () => {
  await apriFormDiLuca();
  await inserisciEConferma('170,3');

  expect(
    await screen.findByText('Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5'),
  ).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
});

it('TC_4.2_3 2500: non salva e mostra “Il punteggio deve essere compreso tra −100 e 2000”', async () => {
  await apriFormDiLuca();
  await inserisciEConferma('2500');

  expect(await screen.findByText('Il punteggio deve essere compreso tra −100 e 2000')).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
});

it('TC_4.2_4 170,5: salva, mostra la classifica aggiornata, chiude il form e conferma', async () => {
  salva.mockResolvedValue(DOPO);
  await apriFormDiLuca();
  await inserisciEConferma('170,5');

  expect(await screen.findByText('I punti di luca_bianchi sono pari a 170,5')).toBeTruthy();
  expect(salva).toHaveBeenCalledWith('lega-1', 'id-luca_bianchi', 170.5);
  expect(screen.getByLabelText('1°, luca_bianchi, 170,5 punti')).toBeTruthy();
  expect(screen.queryByText('Modifica manuale dei punti')).toBeNull();
  // la classifica non viene riletta: bastano le righe restituite dal salvataggio
  expect(leggi).toHaveBeenCalledTimes(1);
});

it('correggendo il valore dopo un errore si può riconfermare', async () => {
  salva.mockResolvedValue(DOPO);
  await apriFormDiLuca();
  await inserisciEConferma('170,3');
  await screen.findByText(MESSAGGI_MODIFICA.formato);

  await fireEvent.changeText(screen.getByLabelText('Punteggio totale'), '170.5');
  expect(screen.queryByText(MESSAGGI_MODIFICA.formato)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

  expect(await screen.findByText('I punti di luca_bianchi sono pari a 170,5')).toBeTruthy();
});

it('5.a: se il salvataggio non riesce lo dice, i punti restano e si può riprovare', async () => {
  salva.mockRejectedValueOnce(new Error('Network request failed')).mockResolvedValueOnce(DOPO);
  await apriFormDiLuca();
  await inserisciEConferma('170,5');

  expect(await screen.findByText(MESSAGGI_MODIFICA.nonRiuscita)).toBeTruthy();
  expect(screen.getByLabelText('1°, luca_bianchi, 168,5 punti')).toBeTruthy();
  expect(screen.queryByText(/sono pari a/)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await screen.findByText('I punti di luca_bianchi sono pari a 170,5')).toBeTruthy();
  expect(salva).toHaveBeenCalledTimes(2);
});

it('“Annulla” chiude il form senza salvare e la classifica resta com’era', async () => {
  await apriFormDiLuca();
  await fireEvent.changeText(screen.getByLabelText('Punteggio totale'), '170,5');
  await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));

  await waitFor(() => expect(screen.queryByText('Modifica manuale dei punti')).toBeNull());
  expect(salva).not.toHaveBeenCalled();
  expect(screen.getByLabelText('1°, luca_bianchi, 168,5 punti')).toBeTruthy();
  expect(screen.queryByText(/sono pari a/)).toBeNull();
});

it('riaprendo il form riparte dal valore attuale, non da quello scritto prima', async () => {
  await apriFormDiLuca();
  await fireEvent.changeText(screen.getByLabelText('Punteggio totale'), '999');
  await fireEvent.press(screen.getByRole('button', { name: 'Annulla' }));

  await fireEvent.press(await screen.findByRole('button', { name: 'Modifica i punti di luca_bianchi' }));

  expect(screen.getByLabelText('Punteggio totale').props.value).toBe('168,5');
});

it('a chi non è Presidente la matita non c’è', async () => {
  leggi.mockResolvedValue({ ...PRIMA, presidente: false });
  await render(<ClassificaDiLegaBoundary idLega="lega-1" />);

  await screen.findByText('Classifica di lega');
  expect(screen.queryByRole('button', { name: /Modifica i punti/ })).toBeNull();
});
