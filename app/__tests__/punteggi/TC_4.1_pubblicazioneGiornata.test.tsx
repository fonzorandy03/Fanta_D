// Test di unità della pubblicazione dei punteggi e dell'aggiornamento della
// classifica (UC-FD-07, passi 7 e 8, card US_FD_10). Un test per ogni caso
// TC_4.1_1–5: dati e oracolo vengono dal Test Case Specification, i totali
// dopo la 12ª giornata da TC_4.3_1 (luca_bianchi 168,5, anna.verdi 161,
// mario.rossi92 154,5). La validazione è quella vera, il DAO è simulato (Test
// Plan, sezione 6.3). La somma dei punti e il riordino stanno nel database:
// li verifica supabase/tests/database/12_pubblicazione_giornata.test.sql.
import { fireEvent, render, screen } from '@testing-library/react-native';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  pubblicaPunteggiGiornata,
  type GiornataDaCalcolare,
  type RigaClassifica,
  type SchedaCalcolata,
} from '@/punteggi/dao/calcoloDao';
import { validaSelezioneGiornata } from '@/punteggi/validazione/calcoloGiornata';

jest.mock('@/punteggi/dao/calcoloDao', () => ({
  calcolaPunteggiGiornata: jest.fn(),
  leggiGiornateDaCalcolare: jest.fn(),
  pubblicaPunteggiGiornata: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const elenco = jest.mocked(leggiGiornateDaCalcolare);
const calcola = jest.mocked(calcolaPunteggiGiornata);
const pubblica = jest.mocked(pubblicaPunteggiGiornata);

const LEGA = 'Lega dell’Irpinia';

// 12ª giornata, conclusa e con tutti i voti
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

// Prima il calcolo, poi la pubblicazione che restituisce la classifica:
// dopo la pubblicazione la giornata esce dall'elenco.
function conCalcoloEPubblicazione(scheda: SchedaCalcolata, classifica: RigaClassifica[]) {
  elenco
    .mockResolvedValueOnce({ lega: LEGA, giornate: [DODICESIMA] })
    .mockResolvedValueOnce({ lega: LEGA, giornate: [{ ...DODICESIMA, calcolata: true }] })
    .mockResolvedValue({ lega: LEGA, giornate: [] });
  calcola.mockResolvedValue({ idGiornata: DODICESIMA.id, numero: 12, schede: [scheda] });
  pubblica.mockResolvedValue({
    idGiornata: DODICESIMA.id,
    numero: 12,
    dataAggiornamento: '2026-12-06T18:00:00+00:00',
    classifica,
  });
}

const apri = () => render(<CalcoloGiornataBoundary idLega="lega-irpinia" />);

async function selezionaCalcolaEPubblica() {
  await fireEvent.press(await screen.findByRole('radio', { name: /Giornata 12/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Pubblica' }));
}

const CONFERMA = 'Punteggi della giornata 12 pubblicati: la classifica è aggiornata.';

beforeEach(() => {
  jest.resetAllMocks();
});

it('TC_4.1_1 nessuna giornata selezionata → niente da pubblicare', async () => {
  const messaggio = 'Seleziona una giornata da calcolare';
  expect(validaSelezioneGiornata(undefined)).toBe(messaggio);
  elenco.mockResolvedValue({ lega: LEGA, giornate: [DODICESIMA] });

  await apri();
  await fireEvent.press(await screen.findByRole('button', { name: 'Calcola giornata' }));

  expect(await screen.findByText(messaggio)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Pubblica' })).toBeNull();
  expect(pubblica).not.toHaveBeenCalled();
});

it('TC_4.1_2 voti non disponibili → nessun riepilogo, classifica invariata', async () => {
  const messaggio = 'I dati della giornata non sono ancora disponibili. Riprova più tardi.';
  elenco.mockResolvedValue({
    lega: LEGA,
    giornate: [
      { ...DODICESIMA, statisticheDisponibili: false, partiteSenzaStatistiche: ['Cavese – Nocerina'] },
    ],
  });
  calcola.mockRejectedValue({ code: 'P0001', message: messaggio });

  await apri();
  await fireEvent.press(await screen.findByRole('radio', { name: /Giornata 12/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));

  expect(await screen.findByText(messaggio)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Pubblica' })).toBeNull();
  expect(screen.queryByText('CLASSIFICA DI LEGA')).toBeNull();
  expect(pubblica).not.toHaveBeenCalled();
});

it('TC_4.1_3 scheda non compilata → 0 punti, il totale non cambia', async () => {
  conCalcoloEPubblicazione(
    {
      ...SOLOFRA_SARNESE,
      partecipante: 'anna.verdi',
      pronostico: null,
      puntiPronostico: 0,
      puntiCalciatori: 0,
      totale: 0,
    },
    [
      { posizione: 1, partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 168.5, puntiGiornata: 7.5 },
      { posizione: 2, partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 161, puntiGiornata: 0 },
      { posizione: 3, partecipante: 'mario.rossi92', nomeSquadra: null, puntiTotali: 154.5, puntiGiornata: 5 },
    ],
  );

  await apri();
  await selezionaCalcolaEPubblica();

  expect(await screen.findByText(CONFERMA)).toBeTruthy();
  expect(screen.getByLabelText('2°, anna.verdi, 161 punti, +0 nella giornata 12')).toBeTruthy();
  expect(pubblica).toHaveBeenCalledWith('giornata-12');
});

it('TC_4.1_4 pronostico 1–1 sbagliato → 2,5 punti aggiunti in classifica', async () => {
  // rispetto a TC_4.1_5 luca_bianchi prende 2,5 punti invece di 7,5:
  // 168,5 − 7,5 + 2,5 = 163,5
  conCalcoloEPubblicazione(
    {
      ...SOLOFRA_SARNESE,
      partecipante: 'luca_bianchi',
      pronostico: { golCasa: 1, golOspite: 1 },
      puntiPronostico: 0,
      puntiCalciatori: 2.5,
      totale: 2.5,
    },
    [
      { posizione: 1, partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 163.5, puntiGiornata: 2.5 },
      { posizione: 2, partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 161, puntiGiornata: 0 },
      { posizione: 3, partecipante: 'mario.rossi92', nomeSquadra: null, puntiTotali: 154.5, puntiGiornata: 5 },
    ],
  );

  await apri();
  await selezionaCalcolaEPubblica();

  expect(await screen.findByText(CONFERMA)).toBeTruthy();
  expect(screen.getByLabelText('1°, luca_bianchi, 163,5 punti, +2,5 nella giornata 12')).toBeTruthy();
  expect(pubblica).toHaveBeenCalledWith('giornata-12');
});

it('TC_4.1_5 pronostico 2–1 esatto → 7,5 punti, dopo "Pubblica" la classifica è aggiornata', async () => {
  conCalcoloEPubblicazione(
    {
      ...SOLOFRA_SARNESE,
      partecipante: 'luca_bianchi',
      pronostico: { golCasa: 2, golOspite: 1 },
      puntiPronostico: 5,
      puntiCalciatori: 2.5,
      totale: 7.5,
    },
    [
      { posizione: 1, partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 168.5, puntiGiornata: 7.5 },
      { posizione: 2, partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 161, puntiGiornata: 0 },
      { posizione: 3, partecipante: 'mario.rossi92', nomeSquadra: null, puntiTotali: 154.5, puntiGiornata: 5 },
    ],
  );

  await apri();
  await fireEvent.press(await screen.findByRole('radio', { name: /Giornata 12/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));

  // il Presidente controlla il riepilogo (passo 7)
  expect(
    await screen.findByLabelText(
      /luca_bianchi, .*Risultato 2–1, pronostico 2–1, Pronostico 5 · calciatori 2,5, totale 7,5$/,
    ),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pubblica' }));

  // punteggi pubblicati e classifica aggiornata (passo 8)
  expect(await screen.findByText(CONFERMA)).toBeTruthy();
  expect(
    screen.getAllByLabelText(/^\d°, /).map((riga) => riga.props.accessibilityLabel),
  ).toEqual([
    '1°, luca_bianchi, 168,5 punti, +7,5 nella giornata 12',
    '2°, anna.verdi, 161 punti, +0 nella giornata 12',
    '3°, mario.rossi92, 154,5 punti, +5 nella giornata 12',
  ]);
  expect(screen.queryByText('PUNTEGGI DELLA GIORNATA 12')).toBeNull();
  expect(pubblica).toHaveBeenCalledWith('giornata-12');
});
