import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import ClassificaDiLegaBoundary from '@/punteggi/boundary/ClassificaDiLegaBoundary';
import { leggiClassifica, type ClassificaDiLega } from '@/punteggi/dao/classificaDao';
import { MESSAGGI_CLASSIFICA } from '@/punteggi/validazione/classifica';

jest.mock('@/punteggi/dao/classificaDao', () => ({ leggiClassifica: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
  // fisso: resetAllMocks toglierebbe l'implementazione al mock di libreria
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiClassifica);

const riga = (posizione: number, partecipante: string, puntiTotali: number, sonoIo = false) => ({
  posizione,
  utenteId: `id-${partecipante}`,
  partecipante,
  nomeSquadra: null,
  puntiTotali,
  sonoIo,
});

const DEMO: ClassificaDiLega = {
  lega: 'Lega Demo',
  ultimaGiornata: 1,
  dataAggiornamento: '2026-12-05T10:00:00+00:00',
  presidente: false,
  righe: [
    riga(1, 'presidente_demo', 7.5),
    riga(2, 'allenatore_demo', 2.5, true),
    riga(3, 'terzo', 1.5),
    riga(4, 'quarto', 0),
  ],
};

const apri = (onModificaPunti?: () => void) =>
  render(<ClassificaDiLegaBoundary idLega="lega-1" onModificaPunti={onModificaPunti} />);

async function tiraGiu() {
  const lista = screen.getByTestId('classifica');
  await act(async () => {
    await lista.props.refreshControl.props.onRefresh();
  });
}

// colore di sfondo del cerchio che contiene il numero di posizione
function sfondoPosizione(numero: string) {
  return StyleSheet.flatten(screen.getByText(numero).parent?.props.style)?.backgroundColor;
}

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(DEMO);
});

it('mostra intestazione, colonne e righe della classifica', async () => {
  await apri();

  expect(await screen.findByText('Lega Demo · aggiornata alla Giornata 1')).toBeTruthy();
  expect(screen.getByText('Classifica di lega')).toBeTruthy();
  expect(screen.getByText('POS. · FANTA-ALLENATORE')).toBeTruthy();
  expect(screen.getByText('PUNTI')).toBeTruthy();
  expect(screen.getByLabelText('1°, presidente_demo, 7,5 punti')).toBeTruthy();
  expect(leggi).toHaveBeenCalledWith('lega-1');
});

it('evidenzia la riga di chi consulta con "(tu)"', async () => {
  await apri();

  expect(await screen.findByLabelText('2°, allenatore_demo (tu), 2,5 punti')).toBeTruthy();
  expect(screen.getByText('allenatore_demo (tu)')).toBeTruthy();
});

it('primo in un cerchio arancione, secondo e terzo in un cerchio chiaro, poi solo il numero', async () => {
  await apri();
  await screen.findByText('presidente_demo');

  expect(sfondoPosizione('1')).toBe('#F58220');
  expect(sfondoPosizione('2')).toBe('#FDEEDF');
  expect(sfondoPosizione('3')).toBe('#FDEEDF');
  expect(sfondoPosizione('4')).toBeUndefined();
});

it('senza giornate pubblicate non dice a quale giornata è aggiornata', async () => {
  leggi.mockResolvedValue({
    ...DEMO,
    ultimaGiornata: null,
    dataAggiornamento: null,
    righe: [riga(1, 'allenatore_demo', 0, true), riga(1, 'presidente_demo', 0)],
  });
  await apri();

  expect(await screen.findByText(MESSAGGI_CLASSIFICA.nessunaPubblicata)).toBeTruthy();
  expect(screen.getByText('Lega Demo')).toBeTruthy();
  expect(screen.queryByText(/aggiornata alla Giornata/)).toBeNull();
  expect(screen.getByLabelText('1°, presidente_demo, 0 punti')).toBeTruthy();
});

it('a chi non partecipa mostra solo il divieto', async () => {
  leggi.mockRejectedValue({ code: '42501' });
  await apri();

  expect(await screen.findByText(MESSAGGI_CLASSIFICA.soloPartecipanti)).toBeTruthy();
  expect(screen.queryByText('Riprova')).toBeNull();
  expect(screen.queryByText('Classifica di lega')).toBeNull();
});

it('se la classifica non si carica permette di riprovare', async () => {
  leggi.mockRejectedValueOnce(new Error('Network request failed'));
  await apri();

  expect(await screen.findByText(MESSAGGI_CLASSIFICA.nonDisponibile)).toBeTruthy();
  await fireEvent.press(screen.getByText('Riprova'));

  expect(await screen.findByText('presidente_demo')).toBeTruthy();
  expect(leggi).toHaveBeenCalledTimes(2);
});

it('tirando giù la lista la classifica si aggiorna', async () => {
  leggi.mockResolvedValueOnce(DEMO).mockResolvedValueOnce({
    ...DEMO,
    ultimaGiornata: 2,
    righe: [riga(1, 'allenatore_demo', 12.5, true), riga(2, 'presidente_demo', 7.5)],
  });
  await apri();
  await screen.findByText('Lega Demo · aggiornata alla Giornata 1');

  await tiraGiu();

  expect(screen.getByText('Lega Demo · aggiornata alla Giornata 2')).toBeTruthy();
  expect(screen.getByLabelText('1°, allenatore_demo (tu), 12,5 punti')).toBeTruthy();
});

it('se l’aggiornamento non riesce restano i dati di prima con l’errore', async () => {
  leggi.mockResolvedValueOnce(DEMO).mockRejectedValueOnce(new Error('Network request failed'));
  await apri();
  await screen.findByText('presidente_demo');

  await tiraGiu();

  expect(screen.getByText(MESSAGGI_CLASSIFICA.nonDisponibile)).toBeTruthy();
  expect(screen.getByLabelText('1°, presidente_demo, 7,5 punti')).toBeTruthy();
});

it('al Presidente la matita è attiva e apre il form di modifica dei punti', async () => {
  leggi.mockResolvedValue({ ...DEMO, presidente: true });
  await apri();

  await fireEvent.press(
    await screen.findByRole('button', { name: 'Modifica i punti di presidente_demo', disabled: false }),
  );

  expect(screen.getByText('Modifica manuale dei punti')).toBeTruthy();
  expect(screen.getByLabelText('Punteggio totale').props.value).toBe('7,5');
  expect(screen.getByText(MESSAGGI_CLASSIFICA.notaPresidente)).toBeTruthy();
});

it('con onModificaPunti la matita passa la riga scelta', async () => {
  const modifica = jest.fn();
  leggi.mockResolvedValue({ ...DEMO, presidente: true });
  await apri(modifica);

  await fireEvent.press(
    await screen.findByRole('button', { name: 'Modifica i punti di allenatore_demo', disabled: false }),
  );

  expect(modifica).toHaveBeenCalledWith(DEMO.righe[1]);
});
