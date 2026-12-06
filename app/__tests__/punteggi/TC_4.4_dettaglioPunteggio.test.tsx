// Test di unità del dettaglio dei punteggi di una scheda (FD-RF-08, mockup
// FD-MU-16). Un test per ogni caso TC_4.4_1–2: dati e oracolo vengono dal Test
// Case Specification. La validazione è quella vera, il DAO è simulato (Test
// Plan, sezione 6.3). I punti e i permessi stanno nel database: li verifica
// supabase/tests/database/16_dettaglio_punteggi.test.sql.
import { fireEvent, render, screen } from '@testing-library/react-native';

import DettaglioPunteggioBoundary from '@/punteggi/boundary/DettaglioPunteggioBoundary';
import { leggiDettaglioPunteggio, type DettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';

jest.mock('@/punteggi/dao/dettaglioPunteggioDao', () => ({ leggiDettaglioPunteggio: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiDettaglioPunteggio);

const REGOLAMENTO = { bonusGol: 3, malusAmmonizione: -0.5, bonusPronosticoEsatto: 5 };

const calciatore = (
  id: number, nome: string, cognome: string, squadra: string, casa: boolean,
  gol: number, ammonizioni: number, punti: number,
) => ({ id, nome, cognome, squadra, casa, gol, ammonizioni, punti });

// TC_4.4_1: scheda di luca_bianchi della 10ª giornata, pronostico 2-1 esatto
const DECIMA: DettaglioPunteggio = {
  idScheda: 'scheda-10',
  lega: 'Lega dell’Irpinia',
  numeroGiornata: 10,
  squadraCasa: 'Roccalbese',
  squadraOspite: 'Città di Fontebella',
  golCasa: 2,
  golOspite: 1,
  compilata: true,
  pronostico: { golCasa: 2, golOspite: 1 },
  puntiPronostico: 5,
  calciatori: [
    calciatore(1, 'Marco', 'Vitale', 'Roccalbese', true, 1, 0, 3),
    calciatore(2, 'Pasquale', 'Grimaldi', 'Roccalbese', true, 0, 1, -0.5),
    calciatore(3, 'Fabio', 'Cerullo', 'Roccalbese', true, 0, 0, 0),
    calciatore(4, 'Alessio', 'Sorrentino', 'Città di Fontebella', false, 0, 0, 0),
    calciatore(5, 'Gianluca', 'Amato', 'Città di Fontebella', false, 1, 0, 3),
  ],
  totale: 10.5,
  regolamento: REGOLAMENTO,
};

// TC_4.4_2: anna.verdi non ha compilato la scheda Solofra – Sarnese della 12ª
const DODICESIMA: DettaglioPunteggio = {
  idScheda: 'scheda-12',
  lega: 'Lega dell’Irpinia',
  numeroGiornata: 12,
  squadraCasa: 'Solofra',
  squadraOspite: 'Sarnese',
  golCasa: 2,
  golOspite: 1,
  compilata: false,
  pronostico: null,
  puntiPronostico: 0,
  calciatori: [],
  totale: 0,
  regolamento: REGOLAMENTO,
};

const apri = (id: string) => render(<DettaglioPunteggioBoundary idScheda={id} />);

// le righe del dettaglio: titolo, motivo e punti, nell'ordine in cui compaiono
const righe = () =>
  screen
    .getAllByLabelText(/ punti$/)
    .map((riga) => riga.props.accessibilityLabel as string)
    .filter((etichetta) => !etichetta.startsWith('Totale scheda'));

beforeEach(() => jest.resetAllMocks());

it('TC_4.4_1 mostra pronostico, calciatori e totale della scheda con i punti di ognuno', async () => {
  leggi.mockResolvedValue(DECIMA);

  await apri('scheda-10');

  expect(await screen.findByText('Roccalbese – Città di Fontebella · Giornata 10')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Dettaglio punteggio' })).toBeTruthy();
  expect(righe()).toEqual([
    'Pronostico risultato esatto, Roccalbese 2 – 1 Città di Fontebella, +5 punti',
    'Marco Vitale · Roccalbese, Gol, +3 punti',
    'Pasquale Grimaldi · Roccalbese, Ammonizione, −0,5 punti',
    'Fabio Cerullo · Roccalbese, —, 0 punti',
    'Alessio Sorrentino · Città di Fontebella, —, 0 punti',
    'Gianluca Amato · Città di Fontebella, Gol, +3 punti',
  ]);
  expect(screen.getByLabelText('Totale scheda: 10,5 punti')).toBeTruthy();
  expect(screen.getByText('10,5')).toBeTruthy();
  expect(
    screen.getByText('Punti assegnati secondo il regolamento della lega: Gol +3, Ammonizione −0,5.'),
  ).toBeTruthy();
  expect(leggi).toHaveBeenCalledWith('scheda-10');
});

it('TC_4.4_2 una scheda non compilata ha totale 0 e lo dice, senza righe di punti', async () => {
  leggi.mockResolvedValue(DODICESIMA);

  await apri('scheda-12');

  expect(await screen.findByText('Solofra – Sarnese · Giornata 12')).toBeTruthy();
  expect(screen.getByLabelText('Totale scheda: 0 punti')).toBeTruthy();
  expect(screen.getByText('Pronostico non inserito o calciatori non schierati.')).toBeTruthy();
  expect(screen.queryByText('Pronostico risultato esatto')).toBeNull();
  expect(screen.queryByText(/Punti assegnati/)).toBeNull();
});

it('con il pronostico sbagliato la riga vale 0 e dice anche il risultato reale', async () => {
  leggi.mockResolvedValue({
    ...DECIMA,
    pronostico: { golCasa: 1, golOspite: 0 },
    puntiPronostico: 0,
    totale: 5.5,
  });

  await apri('scheda-10');

  expect(await screen.findByLabelText(/^Pronostico risultato esatto/)).toHaveProp(
    'accessibilityLabel',
    'Pronostico risultato esatto, Roccalbese 1 – 0 Città di Fontebella · risultato reale 2 – 1, 0 punti',
  );
});

it('con più gol o gol e ammonizioni insieme dice quanti sono', async () => {
  leggi.mockResolvedValue({
    ...DECIMA,
    calciatori: [
      calciatore(1, 'Marco', 'Vitale', 'Roccalbese', true, 2, 0, 6),
      calciatore(2, 'Pasquale', 'Grimaldi', 'Roccalbese', true, 2, 1, 5.5),
    ],
  });

  await apri('scheda-10');

  expect(await screen.findByLabelText('Marco Vitale · Roccalbese, 2 gol, +6 punti')).toBeTruthy();
  expect(
    screen.getByLabelText('Pasquale Grimaldi · Roccalbese, 2 gol · 1 ammonizione, +5,5 punti'),
  ).toBeTruthy();
});

it('prima della pubblicazione dice che i punteggi non ci sono ancora', async () => {
  leggi.mockRejectedValue({ message: 'I punteggi di questa giornata non sono ancora pubblicati' });

  await apri('scheda-11');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'I punteggi di questa giornata non sono ancora pubblicati',
  );
  expect(screen.queryByText('Totale scheda')).toBeNull();
});

it('a chi non partecipa alla lega dice che il dettaglio è riservato', async () => {
  leggi.mockRejectedValue({ code: '42501', message: 'permission denied' });

  await apri('scheda-10');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Solo i partecipanti della lega possono consultare i punteggi',
  );
  expect(screen.queryByRole('button', { name: 'Riprova' })).toBeNull();
});

it('se il server non risponde permette di riprovare', async () => {
  leggi.mockRejectedValueOnce(new Error('rete')).mockResolvedValueOnce(DECIMA);

  await apri('scheda-10');

  expect(await screen.findByRole('alert')).toHaveTextContent('Dettaglio non disponibile. Riprova più tardi.');
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await screen.findByLabelText('Totale scheda: 10,5 punti')).toBeTruthy();
  expect(leggi).toHaveBeenCalledTimes(2);
});

it('il pulsante Indietro è presente', async () => {
  leggi.mockResolvedValue(DECIMA);

  await apri('scheda-10');

  expect(await screen.findByRole('button', { name: 'Indietro' })).toBeTruthy();
});
