import { fireEvent, render, screen } from '@testing-library/react-native';

import ElencoSchedeBoundary from '@/schede/boundary/ElencoSchedeBoundary';
import { leggiMieSchede, type SchedaInElenco } from '@/schede/dao/schedaDao';
import { MESSAGGI } from '@/schede/validazione/scheda';

const mockPush = jest.fn();

jest.mock('@/schede/dao/schedaDao', () => ({ leggiMieSchede: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: jest.fn(), push: mockPush }),
  // nei test la schermata è sempre in primo piano
  useFocusEffect: (effetto: () => void) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effetto, [effetto]),
}));

const leggi = jest.mocked(leggiMieSchede);

const scheda = (id: string, casa: string, altro: Partial<SchedaInElenco> = {}): SchedaInElenco => ({
  id,
  squadraCasa: casa,
  squadraOspite: 'Solofra',
  dataOra: '2026-12-11T14:00:00Z',
  stato: 'da_compilare',
  golCasa: null,
  golOspite: null,
  ...altro,
});

const SCHEDE = {
  lega: 'Lega Demo',
  giornate: [
    {
      numero: 3,
      pubblicata: false,
      inizio: '2026-12-11T14:00:00Z',
      schede: [scheda('a', 'Angri'), scheda('b', 'Nocera', { stato: 'salvata', golCasa: 2, golOspite: 1 })],
    },
    {
      numero: 2,
      pubblicata: false,
      inizio: '2026-12-04T14:00:00Z',
      schede: [scheda('c', 'Sorrento', { stato: 'chiusa' })],
    },
  ],
};

const apri = () => render(<ElencoSchedeBoundary idLega="lega-1" />);

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(SCHEDE);
});

it('mostra le schede dell’ultima giornata con stato e pronostico', async () => {
  await apri();

  expect(await screen.findByText('Lega Demo · Giornata 3')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Angri – Solofra.*Da compilare/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Nocera – Solofra.*pronostico 2–1.*Salvata/ })).toBeTruthy();
  expect(screen.queryByText('Sorrento – Solofra')).toBeNull();
  expect(screen.getByText(/Tutte le schede si chiudono/)).toBeTruthy();
  expect(leggi).toHaveBeenCalledWith('lega-1');
});

it('apre la scheda scelta', async () => {
  await apri();

  await fireEvent.press(await screen.findByRole('button', { name: /Angri – Solofra/ }));

  expect(mockPush).toHaveBeenCalledWith({ pathname: '/scheda/[id]', params: { id: 'a' } });
});

it('dà accesso alle giornate precedenti', async () => {
  await apri();

  await fireEvent.press(await screen.findByRole('button', { name: 'Giornata 2' }));

  expect(screen.getByRole('button', { name: /Sorrento – Solofra.*Chiusa/ })).toBeTruthy();
});

it('nelle giornate pubblicate mostra i punti e apre il dettaglio del punteggio', async () => {
  leggi.mockResolvedValue({
    ...SCHEDE,
    giornate: [
      SCHEDE.giornate[0],
      {
        ...SCHEDE.giornate[1],
        pubblicata: true,
        schede: [
          scheda('c', 'Sorrento', { stato: 'chiusa', punteggio: 10.5 }),
          scheda('d', 'Cava', { stato: 'chiusa', punteggio: 0 }),
        ],
      },
    ],
  });
  await apri();

  await fireEvent.press(await screen.findByRole('button', { name: 'Giornata 2' }));

  expect(screen.getByText('10,5 punti')).toBeTruthy();
  expect(screen.getByText('0 punti')).toBeTruthy();
  expect(screen.queryByText('Chiusa')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Sorrento – Solofra, 10,5 punti' }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/scheda/[id]/punteggio', params: { id: 'c' } });
});

it('avvisa quando la giornata è iniziata', async () => {
  leggi.mockResolvedValue({ lega: 'Lega Demo', giornate: [SCHEDE.giornate[1]] });
  await apri();

  expect(await screen.findByText(/le schede non sono più modificabili/)).toBeTruthy();
});

it('dice quando non ci sono schede', async () => {
  leggi.mockResolvedValue({ lega: 'Lega Demo', giornate: [] });
  await apri();

  expect(await screen.findByText(MESSAGGI.nessunaScheda)).toBeTruthy();
});

it('se la lettura fallisce permette di riprovare', async () => {
  leggi.mockRejectedValueOnce(new Error('Network request failed'));
  await apri();

  await fireEvent.press(await screen.findByText('Riprova'));

  expect(await screen.findByText('Lega Demo · Giornata 3')).toBeTruthy();
});

it('a chi non partecipa alla lega mostra solo il divieto', async () => {
  leggi.mockRejectedValue({ code: '42501' });
  await apri();

  expect(await screen.findByText(MESSAGGI.nonPartecipi)).toBeTruthy();
  expect(screen.queryByText('Riprova')).toBeNull();
});
