import { fireEvent, render, screen } from '@testing-library/react-native';

import CalcoloGiornataBoundary from '@/punteggi/boundary/CalcoloGiornataBoundary';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  type GiornataDaCalcolare,
} from '@/punteggi/dao/calcoloDao';
import { MESSAGGI } from '@/punteggi/validazione/calcoloGiornata';

jest.mock('@/punteggi/dao/calcoloDao', () => ({
  calcolaPunteggiGiornata: jest.fn(),
  leggiGiornateDaCalcolare: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const elenco = jest.mocked(leggiGiornateDaCalcolare);
const calcola = jest.mocked(calcolaPunteggiGiornata);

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

const lista = (...giornate: GiornataDaCalcolare[]) => ({ lega: 'Lega Demo', giornate });

const apri = () => render(<CalcoloGiornataBoundary idLega="lega-1" />);
const scegli = async (nome: RegExp) => fireEvent.press(await screen.findByRole('radio', { name: nome }));
const premiCalcola = () => fireEvent.press(screen.getByRole('button', { name: 'Calcola giornata' }));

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

it('"Pubblica" è previsto ma non attivo', async () => {
  await apri();

  await scegli(/Giornata 1/);
  await premiCalcola();

  expect(await screen.findByRole('button', { name: 'Pubblica', disabled: true })).toBeTruthy();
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
