import { fireEvent, render, screen } from '@testing-library/react-native';

import SchedaDiGiornataBoundary from '@/schede/boundary/SchedaDiGiornataBoundary';
import { leggiScheda, salvaScheda, type Rosa, type Scheda } from '@/schede/dao/schedaDao';
import { MESSAGGI } from '@/schede/validazione/scheda';

const mockReplace = jest.fn();

jest.mock('@/schede/dao/schedaDao', () => ({ leggiScheda: jest.fn(), salvaScheda: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => false, back: jest.fn(), replace: mockReplace }),
}));

const leggi = jest.mocked(leggiScheda);
const salva = jest.mocked(salvaScheda);

const rosa = (id: number, nome: string, primo: number, schierati: number[] = []): Rosa => ({
  id,
  nome,
  calciatori: [0, 1, 2, 3, 4].map((n) => ({
    id: primo + n,
    nome: 'Nome',
    cognome: `Numero${primo + n}`,
    ruolo: n === 0 ? 'portiere' : 'attaccante',
    schierato: schierati.includes(primo + n),
  })),
});

const SCHEDA: Scheda = {
  id: 'scheda-1',
  idLega: 'lega-1',
  numeroGiornata: 2,
  dataOra: '2026-12-11T14:00:00Z',
  inizioGiornata: '2026-12-11T14:00:00Z',
  chiusa: false,
  salvataAlmenoUnaVolta: false,
  golCasa: null,
  golOspite: null,
  bonusGol: 3,
  squadraCasa: rosa(1, 'Angri', 1),
  squadraOspite: rosa(2, 'Solofra', 11),
};

const SALVATA: Scheda = {
  ...SCHEDA,
  salvataAlmenoUnaVolta: true,
  golCasa: 2,
  golOspite: 0,
  squadraCasa: rosa(1, 'Angri', 1, [1, 2, 3, 4]),
  squadraOspite: rosa(2, 'Solofra', 11, [11]),
};

const calciatore = (numero: number) => screen.getByRole('checkbox', { name: new RegExp(`Numero${numero},`) });

async function apri() {
  await render(<SchedaDiGiornataBoundary idScheda="scheda-1" />);
}

async function compila(golCasa: string, golOspite: string, numeri: number[]) {
  await fireEvent.changeText(await screen.findByLabelText('Gol Angri'), golCasa);
  await fireEvent.changeText(screen.getByLabelText('Gol Solofra'), golOspite);
  for (const numero of numeri) await fireEvent.press(calciatore(numero));
}

const premiSalva = () => fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

beforeEach(() => {
  jest.resetAllMocks();
  leggi.mockResolvedValue(SCHEDA);
  salva.mockResolvedValue({ esito: 'salvata' });
});

it('mostra i campi del risultato e le rose raggruppate per ruolo', async () => {
  await apri();

  expect((await screen.findByLabelText('Gol Angri')).props.value).toBe('');
  expect(screen.getByText('Angri – Solofra')).toBeTruthy();
  expect(screen.getAllByText('Portieri')).toHaveLength(2);
  expect(screen.getAllByText('Attaccanti')).toHaveLength(2);
  expect(screen.getAllByRole('checkbox', { checked: false })).toHaveLength(10);
  expect(screen.getByText('0/5')).toBeTruthy();
  expect(leggi).toHaveBeenCalledWith('scheda-1');
});

it('salva pronostico e calciatori e mostra la conferma', async () => {
  await apri();

  await compila('2', '1', [1, 2, 3, 4, 11]);
  expect(screen.getByText('5/5')).toBeTruthy();
  await premiSalva();

  expect(await screen.findByText(MESSAGGI.salvataggioRiuscito)).toBeTruthy();
  expect(salva).toHaveBeenCalledWith('scheda-1', 2, 1, [1, 2, 3, 4, 11]);
});

it('ripresenta una scheda salvata, modificabile', async () => {
  leggi.mockResolvedValue(SALVATA);
  await apri();

  expect((await screen.findByLabelText('Gol Angri')).props.value).toBe('2');
  expect(screen.getByLabelText('Gol Solofra').props.value).toBe('0');
  expect(screen.getByText('5/5')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Aggiungi un gol Angri' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Togli un gol Solofra' }));
  await premiSalva();

  expect(salva).toHaveBeenCalledWith('scheda-1', 3, 0, [1, 2, 3, 4, 11]);
});

it.each([['', '1'], ['21', '1'], ['2', '-1'], ['1.5', '1']])(
  'rifiuta il risultato "%s"–"%s" (4.a)',
  async (casa, ospite) => {
    await apri();

    await compila(casa, ospite, [1, 2, 3, 4, 11]);
    await premiSalva();

    expect(await screen.findByText(MESSAGGI.risultatoNonValido)).toBeTruthy();
    expect(salva).not.toHaveBeenCalled();
  },
);

it.each([[[1, 2, 3, 11]], [[1, 2, 3, 4, 11, 12]]])(
  'richiede esattamente 5 calciatori, non %j (4.b)',
  async (numeri) => {
    await apri();

    await compila('1', '1', numeri);
    await premiSalva();

    expect(await screen.findByText(MESSAGGI.numeroCalciatori)).toBeTruthy();
    expect(screen.getByText(`${numeri.length}/5`)).toBeTruthy();
    expect(salva).not.toHaveBeenCalled();
  },
);

it('dice quale squadra manca (4.c)', async () => {
  await apri();

  await compila('1', '1', [1, 2, 3, 4, 5]);
  await premiSalva();

  expect(
    await screen.findByText('Non puoi salvare: manca almeno un calciatore del Solofra'),
  ).toBeTruthy();
  expect(screen.getByText('Solofra: 0 (min. 1)')).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
});

it('se la giornata inizia mentre si compila, chiude la scheda mai salvata (4.d)', async () => {
  salva.mockResolvedValue({ esito: 'chiusa', salvataAlmenoUnaVolta: false });
  await apri();

  await compila('2', '1', [1, 2, 3, 4, 11]);
  await premiSalva();

  expect(await screen.findByText(MESSAGGI.nonModificabile)).toBeTruthy();
  expect(screen.getByText(MESSAGGI.maiSalvata)).toBeTruthy();
  expect(screen.getByText('0/5')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Salva' })).toBeNull();
});

it('se la scheda era salvata, alla chiusura restano i dati del server (4.d)', async () => {
  leggi.mockResolvedValue(SALVATA);
  salva.mockResolvedValue({ esito: 'chiusa', salvataAlmenoUnaVolta: true });
  await apri();

  await fireEvent.changeText(await screen.findByLabelText('Gol Angri'), '9');
  await premiSalva();

  expect(await screen.findByText(MESSAGGI.nonModificabile)).toBeTruthy();
  expect(screen.queryByText(MESSAGGI.maiSalvata)).toBeNull();
  expect(screen.getByLabelText('Gol Angri: 2')).toBeTruthy();
  expect(screen.getByText('5/5')).toBeTruthy();
});

it('una scheda chiusa si apre in sola lettura', async () => {
  leggi.mockResolvedValue({ ...SCHEDA, chiusa: true });
  await apri();

  expect(await screen.findByText(MESSAGGI.nonModificabile)).toBeTruthy();
  expect(screen.getByText(MESSAGGI.maiSalvata)).toBeTruthy();
  expect(screen.getByText('Non inserito')).toBeTruthy();
  expect(screen.queryByLabelText('Gol Angri')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Salva' })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Torna alle schede' }));
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/lega/[idLega]/schede', params: { idLega: 'lega-1' } });
});

it('se il salvataggio fallisce invita a riprovare e tiene i dati (5.a)', async () => {
  salva.mockRejectedValue(new Error('Network request failed'));
  await apri();

  await compila('2', '1', [1, 2, 3, 4, 11]);
  await premiSalva();

  expect(await screen.findByText(MESSAGGI.salvataggioNonRiuscito)).toBeTruthy();
  expect(screen.getByLabelText('Gol Angri').props.value).toBe('2');
  expect(screen.getByText('5/5')).toBeTruthy();
});

it('non mostra la scheda di un altro', async () => {
  leggi.mockRejectedValue({ code: '42501' });
  await apri();

  expect(await screen.findByText(MESSAGGI.nonTua)).toBeTruthy();
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('se la scheda non si carica permette di riprovare', async () => {
  leggi.mockRejectedValueOnce(new Error('Network request failed'));
  await apri();

  expect(await screen.findByText(MESSAGGI.schedeNonDisponibili)).toBeTruthy();
  await fireEvent.press(screen.getByText('Riprova'));

  expect(await screen.findByLabelText('Gol Angri')).toBeTruthy();
});
