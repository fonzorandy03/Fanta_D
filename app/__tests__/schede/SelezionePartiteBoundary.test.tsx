import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import SelezionePartiteBoundary from '@/schede/boundary/SelezionePartiteBoundary';
import { leggiGiornataCorrente, salvaPartiteGiornata } from '@/schede/dao/giornataDao';
import { MESSAGGI } from '@/schede/validazione/selezionePartite';

jest.mock('@/schede/dao/giornataDao', () => ({
  leggiGiornataCorrente: jest.fn(),
  salvaPartiteGiornata: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn() }),
}));

const leggi = jest.mocked(leggiGiornataCorrente);
const salva = jest.mocked(salvaPartiteGiornata);

const GIORNATA = {
  girone: 'Girone H',
  numeroGiornata: 2,
  partite: [
    { id: 1, squadraCasa: 'Virtus Valle', squadraOspite: 'Atletico Montecorvo', dataOra: '2026-12-13T14:00:00Z', selezionata: false },
    { id: 2, squadraCasa: 'Libertas Murgia', squadraOspite: 'Sporting Gargano', dataOra: '2026-12-13T15:00:00Z', selezionata: false },
  ],
};

const PRIMA = /Virtus Valle – Atletico Montecorvo/;
const SECONDA = /Libertas Murgia – Sporting Gargano/;

async function apri() {
  await render(<SelezionePartiteBoundary idLega="lega-1" />);
}

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(GIORNATA);
  salva.mockResolvedValue();
});

it('mostra girone, giornata e partite della giornata corrente', async () => {
  await apri();

  expect(await screen.findByText('Girone H · Giornata 2')).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: PRIMA, checked: false })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: SECONDA, checked: false })).toBeTruthy();
  expect(screen.getByText('0 selezionate')).toBeTruthy();
  expect(leggi).toHaveBeenCalledWith('lega-1');
});

it('ripresenta selezionate le partite già salvate (1.c)', async () => {
  leggi.mockResolvedValue({
    ...GIORNATA,
    partite: [{ ...GIORNATA.partite[0], selezionata: true }, GIORNATA.partite[1]],
  });
  await apri();

  expect(await screen.findByRole('checkbox', { name: PRIMA, checked: true })).toBeTruthy();
  expect(screen.getByText('1 selezionata')).toBeTruthy();
});

it('salva le partite scelte e mostra la conferma', async () => {
  await apri();

  await fireEvent.press(await screen.findByRole('checkbox', { name: PRIMA }));
  await fireEvent.press(screen.getByRole('checkbox', { name: SECONDA }));
  await fireEvent.press(screen.getByRole('checkbox', { name: PRIMA }));
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

  expect(await screen.findByText(MESSAGGI.salvataggioRiuscito)).toBeTruthy();
  expect(salva).toHaveBeenCalledWith('lega-1', 2, [2]);
});

it('senza partite non salva e avvisa (4.a)', async () => {
  await apri();

  await fireEvent.press(await screen.findByRole('button', { name: 'Salva' }));

  expect(await screen.findByText(MESSAGGI.nessunaPartita)).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
});

it('avvisa se la giornata è già iniziata (4.b)', async () => {
  salva.mockRejectedValue({ code: 'P0001', message: MESSAGGI.giornataIniziata });
  await apri();

  await fireEvent.press(await screen.findByRole('checkbox', { name: PRIMA }));
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

  expect(await screen.findByText(MESSAGGI.giornataIniziata)).toBeTruthy();
});

it('se il salvataggio fallisce mostra un errore e tiene la selezione (5.a)', async () => {
  salva.mockRejectedValue(new Error('Network request failed'));
  await apri();

  await fireEvent.press(await screen.findByRole('checkbox', { name: PRIMA }));
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

  expect(await screen.findByText(MESSAGGI.salvataggioNonRiuscito)).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: PRIMA, checked: true })).toBeTruthy();
});

it('senza calendario invita a riprovare (2.a)', async () => {
  leggi.mockResolvedValueOnce({ girone: 'Girone H', numeroGiornata: null, partite: [] });
  await apri();

  expect(await screen.findByText(MESSAGGI.calendarioNonDisponibile)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Salva' })).toBeNull();

  await fireEvent.press(screen.getByText('Riprova'));

  expect(await screen.findByText('Girone H · Giornata 2')).toBeTruthy();
});

it('se la lettura fallisce mostra lo stesso invito a riprovare', async () => {
  leggi.mockRejectedValue(new Error('Network request failed'));
  await apri();

  expect(await screen.findByText(MESSAGGI.calendarioNonDisponibile)).toBeTruthy();
});

it('a chi non è Presidente mostra solo il divieto', async () => {
  leggi.mockRejectedValue({ code: '42501', message: MESSAGGI.soloPresidente });
  await apri();

  await waitFor(() => expect(screen.getByText(MESSAGGI.soloPresidente)).toBeTruthy());
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Salva' })).toBeNull();
  expect(screen.queryByText('Riprova')).toBeNull();
});
