// Test di unità della consultazione della classifica di lega (FD-RF-07,
// mockup FD-MU-19). Un test per ogni caso TC_4.3_1–3: dati e oracolo vengono
// dal Test Case Specification. La validazione è quella vera, il DAO è
// simulato (Test Plan, sezione 6.3). Ordine, totali e permessi stanno nel
// database: li verifica supabase/tests/database/13_consultazione_classifica.test.sql.
import { act, render, screen } from '@testing-library/react-native';

import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';
import { leggiClassifica, type ClassificaDiLega } from '@/punteggi/dao/classificaDao';

jest.mock('@/punteggi/dao/classificaDao', () => ({ leggiClassifica: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiClassifica);

const LEGA = 'Lega dell’Irpinia';

// Punteggi della 12ª giornata pubblicati
function dopoLaDodicesima(io: string, presidente: boolean): ClassificaDiLega {
  return {
    lega: LEGA,
    ultimaGiornata: 12,
    dataAggiornamento: '2026-11-30T17:00:00+00:00',
    presidente,
    righe: [
      { posizione: 1, utenteId: 'id-luca_bianchi', partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 168.5, sonoIo: io === 'luca_bianchi' },
      { posizione: 2, utenteId: 'id-anna.verdi', partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 161, sonoIo: io === 'anna.verdi' },
      { posizione: 3, utenteId: 'id-mario.rossi92', partecipante: 'mario.rossi92', nomeSquadra: null, puntiTotali: 154.5, sonoIo: io === 'mario.rossi92' },
    ],
  };
}

// Punteggi della 13ª pubblicati: 4, 15 e 8 punti
const DOPO_LA_TREDICESIMA: ClassificaDiLega = {
  lega: LEGA,
  ultimaGiornata: 13,
  dataAggiornamento: '2026-12-06T17:00:00+00:00',
  presidente: false,
  righe: [
    { posizione: 1, utenteId: 'id-anna.verdi', partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 176, sonoIo: false },
    { posizione: 2, utenteId: 'id-luca_bianchi', partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 172.5, sonoIo: true },
    { posizione: 3, utenteId: 'id-mario.rossi92', partecipante: 'mario.rossi92', nomeSquadra: null, puntiTotali: 162.5, sonoIo: false },
  ],
};

const apri = () => render(<ClassificaDiLegaBoundary idLega="lega-irpinia" />);

// le righe della classifica nell'ordine in cui compaiono
const righe = () => screen.getAllByLabelText(/^\d°, /).map((riga) => riga.props.accessibilityLabel);

async function riapri() {
  const lista = screen.getByTestId('classifica');
  await act(async () => {
    await lista.props.refreshControl.props.onRefresh();
  });
}

beforeEach(() => {
  jest.resetAllMocks();
});

it('TC_4.3_1 il fanta-allenatore vede la classifica per punti decrescenti, senza modifica dei punti', async () => {
  leggi.mockResolvedValue(dopoLaDodicesima('luca_bianchi', false));

  await apri();

  expect(await screen.findByText(`${LEGA} · aggiornata alla Giornata 12`)).toBeTruthy();
  expect(righe()).toEqual([
    '1°, luca_bianchi (tu), 168,5 punti',
    '2°, anna.verdi, 161 punti',
    '3°, mario.rossi92, 154,5 punti',
  ]);
  expect(screen.queryByRole('button', { name: /Modifica i punti/ })).toBeNull();
  expect(screen.queryByText(/Modifica manuale dei punti/)).toBeNull();
  expect(leggi).toHaveBeenCalledWith('lega-irpinia');
});

it('TC_4.3_2 prima della pubblicazione resta la 12ª, dopo "Pubblica" la classifica si aggiorna e si riordina', async () => {
  // la 13ª è calcolata ma non pubblicata: il server restituisce ancora i totali della 12ª
  leggi
    .mockResolvedValueOnce(dopoLaDodicesima('luca_bianchi', false))
    .mockResolvedValueOnce(DOPO_LA_TREDICESIMA);

  await apri();

  expect(await screen.findByText(`${LEGA} · aggiornata alla Giornata 12`)).toBeTruthy();
  expect(righe()).toEqual([
    '1°, luca_bianchi (tu), 168,5 punti',
    '2°, anna.verdi, 161 punti',
    '3°, mario.rossi92, 154,5 punti',
  ]);

  // il Presidente pubblica la 13ª e il fanta-allenatore riapre la classifica
  await riapri();

  expect(screen.getByText(`${LEGA} · aggiornata alla Giornata 13`)).toBeTruthy();
  expect(righe()).toEqual([
    '1°, anna.verdi, 176 punti',
    '2°, luca_bianchi (tu), 172,5 punti',
    '3°, mario.rossi92, 162,5 punti',
  ]);
});

it('TC_4.3_3 il Presidente vede la stessa classifica e la matita accanto ai punti di ogni partecipante', async () => {
  leggi.mockResolvedValue(dopoLaDodicesima('mario.rossi92', true));

  await apri();

  expect(await screen.findByText(`${LEGA} · aggiornata alla Giornata 12`)).toBeTruthy();
  expect(righe()).toEqual([
    '1°, luca_bianchi, 168,5 punti',
    '2°, anna.verdi, 161 punti',
    '3°, mario.rossi92 (tu), 154,5 punti',
  ]);
  for (const partecipante of ['luca_bianchi', 'anna.verdi', 'mario.rossi92']) {
    expect(screen.getByRole('button', { name: `Modifica i punti di ${partecipante}` })).toBeTruthy();
  }
  expect(screen.getByText('Modifica manuale dei punti: visibile solo al Presidente di Lega')).toBeTruthy();
});
