// Test di unità del calcolo del punteggio di giornata (UC-FD-07, passi 1-6).
// Un test per ogni caso TC_4.1_1–5: dati e oracolo vengono dal Test Case
// Specification. La validazione è quella vera, il DAO è simulato (Test Plan,
// sezione 6.3). La formula dei punti sta nel database: gli stessi numeri sono
// verificati da supabase/tests/database/11_calcolo_giornata.test.sql.
import { fireEvent, render, screen } from '@testing-library/react-native';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  type GiornataDaCalcolare,
  type SchedaCalcolata,
} from '@/punteggi/dao/calcoloDao';
import { validaSelezioneGiornata } from '@/punteggi/validazione/calcoloGiornata';

jest.mock('@/punteggi/dao/calcoloDao', () => ({
  calcolaPunteggiGiornata: jest.fn(),
  leggiGiornateDaCalcolare: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const elenco = jest.mocked(leggiGiornateDaCalcolare);
const calcola = jest.mocked(calcolaPunteggiGiornata);

// "Lega dell'Irpinia", 12ª giornata
const DODICESIMA: GiornataDaCalcolare = {
  id: 'giornata-12',
  numero: 12,
  calcolata: false,
  statisticheDisponibili: true,
  partiteSenzaStatistiche: [],
};

// Solofra – Sarnese 2–1: Rossi 1 gol, Esposito 1 ammonizione
const SOLOFRA_SARNESE = {
  id: 'scheda-1',
  nomeSquadra: null,
  squadraCasa: 'Solofra',
  squadraOspite: 'Sarnese',
  golCasa: 2,
  golOspite: 1,
};

function conGiornata(giornata: GiornataDaCalcolare) {
  elenco.mockResolvedValue({ lega: 'Lega dell’Irpinia', giornate: [giornata] });
}

function conRiepilogo(scheda: SchedaCalcolata) {
  calcola.mockResolvedValue({ idGiornata: DODICESIMA.id, numero: 12, schede: [scheda] });
}

const apri = () => render(<CalcoloGiornataBoundary idLega="lega-irpinia" />);

async function selezionaECalcola() {
  await fireEvent.press(await screen.findByRole('radio', { name: /Giornata 12/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));
}

beforeEach(() => {
  jest.resetAllMocks();
  conGiornata(DODICESIMA);
});

it('TC_4.1_1 nessuna giornata selezionata → errore', async () => {
  const messaggio = 'Seleziona una giornata da calcolare';
  expect(validaSelezioneGiornata(undefined)).toBe(messaggio);

  await apri();
  await fireEvent.press(await screen.findByRole('button', { name: 'Calcola giornata' }));

  expect(await screen.findByText(messaggio)).toBeTruthy();
  expect(calcola).not.toHaveBeenCalled();
});

it('TC_4.1_2 voti di una partita non disponibili → il calcolo non viene avviato', async () => {
  const messaggio = 'I dati della giornata non sono ancora disponibili. Riprova più tardi.';
  conGiornata({
    ...DODICESIMA,
    statisticheDisponibili: false,
    partiteSenzaStatistiche: ['Cavese – Nocerina'],
  });
  // il controllo sui voti è del database: qui il DAO ne simula il rifiuto
  calcola.mockRejectedValue({ code: 'P0001', message: messaggio });

  await apri();
  await selezionaECalcola();

  expect(await screen.findByText(messaggio)).toBeTruthy();
  expect(screen.getByText('Mancano i voti di Cavese – Nocerina')).toBeTruthy();
  expect(screen.queryByText('PUNTEGGI DELLA GIORNATA 12')).toBeNull();
  expect(calcola).toHaveBeenCalledTimes(1);
});

it('TC_4.1_3 scheda non compilata → 0 punti', async () => {
  conRiepilogo({
    ...SOLOFRA_SARNESE,
    partecipante: 'anna.verdi',
    pronostico: null,
    puntiPronostico: 0,
    puntiCalciatori: 0,
    totale: 0,
  });

  await apri();
  await selezionaECalcola();

  expect(
    await screen.findByLabelText(/anna\.verdi, Solofra – Sarnese, .*scheda non compilata, .*totale 0$/),
  ).toBeTruthy();
  expect(calcola).toHaveBeenCalledWith('giornata-12');
});

it('TC_4.1_4 pronostico 1–1 sbagliato → 2,5 punti', async () => {
  conRiepilogo({
    ...SOLOFRA_SARNESE,
    partecipante: 'luca_bianchi',
    pronostico: { golCasa: 1, golOspite: 1 },
    puntiPronostico: 0,
    puntiCalciatori: 2.5,
    totale: 2.5,
  });

  await apri();
  await selezionaECalcola();

  expect(
    await screen.findByLabelText(
      /luca_bianchi, .*Risultato 2–1, pronostico 1–1, Pronostico 0 · calciatori 2,5, totale 2,5$/,
    ),
  ).toBeTruthy();
  expect(calcola).toHaveBeenCalledWith('giornata-12');
});

it('TC_4.1_5 pronostico 2–1 esatto → 7,5 punti', async () => {
  conRiepilogo({
    ...SOLOFRA_SARNESE,
    partecipante: 'luca_bianchi',
    pronostico: { golCasa: 2, golOspite: 1 },
    puntiPronostico: 5,
    puntiCalciatori: 2.5,
    totale: 7.5,
  });

  await apri();
  await selezionaECalcola();

  expect(
    await screen.findByLabelText(
      /luca_bianchi, .*Risultato 2–1, pronostico 2–1, Pronostico 5 · calciatori 2,5, totale 7,5$/,
    ),
  ).toBeTruthy();
  // dopo il calcolo il Presidente può pubblicare: la pubblicazione e la
  // classifica (card US_FD_10) sono in TC_4.1_pubblicazioneGiornata.test.tsx
  expect(screen.getByRole('button', { name: 'Pubblica', disabled: false })).toBeTruthy();
});
