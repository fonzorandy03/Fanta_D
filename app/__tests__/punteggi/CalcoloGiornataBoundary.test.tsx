import { fireEvent, render, screen } from '@testing-library/react-native';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  pubblicaPunteggiGiornata,
  type GiornataDaCalcolare,
  type Pubblicazione,
} from '@/punteggi/dao/calcoloDao';
import { MESSAGGI } from '@/punteggi/validazione/calcoloGiornata';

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

const GIORNATA: GiornataDaCalcolare = {
  id: 'giornata-1',
  numero: 1,
  calcolata: false,
  statisticheDisponibili: true,
  partiteSenzaStatistiche: [],
};

const SENZA_VOTI: GiornataDaCalcolare = {
  id: 'giornata-3',
  numero: 3,
  calcolata: false,
  statisticheDisponibili: false,
  partiteSenzaStatistiche: ['Libertas Murgia – Audax Torre Alta'],
};

const RIEPILOGO = { idGiornata: 'giornata-1', numero: 1, schede: [] };

const PUBBLICAZIONE: Pubblicazione = {
  idGiornata: 'giornata-1',
  numero: 1,
  dataAggiornamento: '2026-12-05T10:00:00+00:00',
  classifica: [
    { posizione: 1, partecipante: 'presidente_demo', nomeSquadra: 'Lupi', puntiTotali: 7.5, puntiGiornata: 7.5 },
    { posizione: 2, partecipante: 'allenatore_demo', nomeSquadra: null, puntiTotali: 2.5, puntiGiornata: 2.5 },
  ],
};

const lista = (...giornate: GiornataDaCalcolare[]) => ({ lega: 'Lega Demo', giornate });

const apri = () => render(<CalcoloGiornataBoundary idLega="lega-1" />);
const scegli = async (nome: RegExp) => fireEvent.press(await screen.findByRole('radio', { name: nome }));
const premiCalcola = () => fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));
const premiPubblica = async () =>
  fireEvent.press(await screen.findByRole('button', { name: 'Pubblica' }));

async function calcolaLaPrima() {
  await apri();
  await scegli(/Giornata 1/);
  await premiCalcola();
}

beforeEach(() => {
  jest.resetAllMocks();
  elenco.mockResolvedValue(lista(GIORNATA, SENZA_VOTI));
  calcola.mockResolvedValue(RIEPILOGO);
});

it('mostra le giornate concluse, nessuna già selezionata', async () => {
  await apri();

  expect(await screen.findByRole('radio', { name: 'Giornata 1, da calcolare', checked: false })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Giornata 3, voti non disponibili', checked: false })).toBeTruthy();
  expect(screen.getByText('Mancano i voti di Libertas Murgia – Audax Torre Alta')).toBeTruthy();
  expect(screen.getByText('Lega Demo')).toBeTruthy();
});

it('dopo il calcolo mostra il riepilogo e la giornata risulta calcolata', async () => {
  elenco
    .mockResolvedValueOnce(lista(GIORNATA))
    .mockResolvedValueOnce(lista({ ...GIORNATA, calcolata: true }));
  await apri();

  await scegli(/Giornata 1/);
  await premiCalcola();

  expect(await screen.findByText('PUNTEGGI DELLA GIORNATA 1')).toBeTruthy();
  expect(await screen.findByRole('radio', { name: 'Giornata 1, già calcolata', checked: true })).toBeTruthy();
  expect(calcola).toHaveBeenCalledWith('giornata-1');
});

it('dopo il calcolo "Pubblica" è attivo e avvisa che dopo non si ricalcola', async () => {
  await calcolaLaPrima();

  expect(await screen.findByRole('button', { name: 'Pubblica', disabled: false })).toBeTruthy();
  expect(screen.getByText(/non si può più\s+ricalcolare/)).toBeTruthy();
});

it('pubblica i punteggi del riepilogo e mostra la classifica aggiornata', async () => {
  elenco
    .mockResolvedValueOnce(lista(GIORNATA))
    .mockResolvedValueOnce(lista({ ...GIORNATA, calcolata: true }))
    .mockResolvedValueOnce(lista());
  pubblica.mockResolvedValue(PUBBLICAZIONE);

  await calcolaLaPrima();
  await premiPubblica();

  expect(
    await screen.findByText('Punteggi della giornata 1 pubblicati: la classifica è aggiornata.'),
  ).toBeTruthy();
  expect(screen.getByLabelText('1°, presidente_demo · Lupi, 7,5 punti, +7,5 nella giornata 1')).toBeTruthy();
  expect(screen.getByLabelText('2°, allenatore_demo, 2,5 punti, +2,5 nella giornata 1')).toBeTruthy();
  expect(screen.queryByText('PUNTEGGI DELLA GIORNATA 1')).toBeNull();
  // la giornata pubblicata esce dall'elenco
  expect(screen.getByText(MESSAGGI.nessunaDaCalcolare)).toBeTruthy();
  expect(pubblica).toHaveBeenCalledWith('giornata-1');
});

it('se la pubblicazione non riesce lo dice e permette di riprovare (8.a)', async () => {
  elenco
    .mockResolvedValueOnce(lista(GIORNATA))
    .mockResolvedValue(lista({ ...GIORNATA, calcolata: true }));
  pubblica.mockRejectedValueOnce(new Error('Network request failed')).mockResolvedValueOnce(PUBBLICAZIONE);

  await calcolaLaPrima();
  await premiPubblica();

  expect(await screen.findByText(MESSAGGI.pubblicazioneNonRiuscita)).toBeTruthy();
  expect(screen.getByText('PUNTEGGI DELLA GIORNATA 1')).toBeTruthy();
  expect(screen.queryByText('CLASSIFICA DI LEGA')).toBeNull();

  await premiPubblica();

  expect(await screen.findByText('CLASSIFICA DI LEGA')).toBeTruthy();
  expect(screen.queryByText(MESSAGGI.pubblicazioneNonRiuscita)).toBeNull();
  expect(pubblica).toHaveBeenCalledTimes(2);
});

it('se la risposta si perde ma la giornata risulta pubblicata non fa riprovare', async () => {
  elenco
    .mockResolvedValueOnce(lista(GIORNATA))
    .mockResolvedValueOnce(lista({ ...GIORNATA, calcolata: true }))
    .mockResolvedValueOnce(lista());
  pubblica.mockRejectedValue(new Error('Network request failed'));

  await calcolaLaPrima();
  await premiPubblica();

  expect(await screen.findByText(MESSAGGI.giaPubblicata)).toBeTruthy();
  expect(screen.queryByText('PUNTEGGI DELLA GIORNATA 1')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Pubblica' })).toBeNull();
});

it('scegliendo un’altra giornata la classifica pubblicata sparisce', async () => {
  elenco
    .mockResolvedValueOnce(lista(GIORNATA, SENZA_VOTI))
    .mockResolvedValueOnce(lista({ ...GIORNATA, calcolata: true }, SENZA_VOTI))
    .mockResolvedValueOnce(lista(SENZA_VOTI));
  pubblica.mockResolvedValue(PUBBLICAZIONE);

  await calcolaLaPrima();
  await premiPubblica();
  await screen.findByText('CLASSIFICA DI LEGA');
  await scegli(/Giornata 3/);

  expect(screen.queryByText('CLASSIFICA DI LEGA')).toBeNull();
});

it('avvisa che una giornata già calcolata verrà aggiornata e la ricalcola', async () => {
  elenco.mockResolvedValue(lista({ ...GIORNATA, calcolata: true }));
  await apri();

  await scegli(/Giornata 1, già calcolata/);
  expect(screen.getByText(/calcolandola di\s+nuovo/)).toBeTruthy();
  await premiCalcola();

  expect(await screen.findByText('PUNTEGGI DELLA GIORNATA 1')).toBeTruthy();
  expect(calcola).toHaveBeenCalledWith('giornata-1');
});

it('cambiando giornata spariscono riepilogo ed errori', async () => {
  await apri();

  await scegli(/Giornata 1/);
  await premiCalcola();
  await screen.findByText('PUNTEGGI DELLA GIORNATA 1');
  await scegli(/Giornata 3/);

  expect(screen.queryByText('PUNTEGGI DELLA GIORNATA 1')).toBeNull();
});

it('se la giornata è stata pubblicata nel frattempo lo dice e aggiorna l’elenco', async () => {
  elenco.mockResolvedValueOnce(lista(GIORNATA)).mockResolvedValueOnce(lista());
  calcola.mockRejectedValue({ code: 'P0001', message: MESSAGGI.giaPubblicata });
  await apri();

  await scegli(/Giornata 1/);
  await premiCalcola();

  expect(await screen.findByText(MESSAGGI.giaPubblicata)).toBeTruthy();
  expect(await screen.findByText(MESSAGGI.nessunaDaCalcolare)).toBeTruthy();
});

it('senza giornate da calcolare lo dice', async () => {
  elenco.mockResolvedValue(lista());
  await apri();

  expect(await screen.findByText(MESSAGGI.nessunaDaCalcolare)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Calcola giornata' })).toBeNull();
});

it('a chi non è Presidente mostra solo il divieto', async () => {
  elenco.mockRejectedValue({ code: '42501' });
  await apri();

  expect(await screen.findByText(MESSAGGI.soloPresidente)).toBeTruthy();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.queryByText('Riprova')).toBeNull();
});

it('se l’elenco non si carica permette di riprovare', async () => {
  elenco.mockRejectedValueOnce(new Error('Network request failed'));
  await apri();

  expect(await screen.findByText(MESSAGGI.elencoNonDisponibile)).toBeTruthy();
  await fireEvent.press(screen.getByText('Riprova'));

  expect(await screen.findByRole('radio', { name: /Giornata 1/ })).toBeTruthy();
});
