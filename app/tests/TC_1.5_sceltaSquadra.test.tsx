// US_FD_31: schermata "Squadra del cuore" (FD-RF-31, mockup FD-MU-3), lato GUI.
// Control e validazione sono veri, si simula solo squadraCuoreDao.
// Risultati attesi da TCS §1.1.5 e TP §11.1.5.
import { fireEvent, render, screen } from '@testing-library/react-native';

import SceltaSquadraBoundary, { siglaSquadra } from '@/account/boundary/SceltaSquadraBoundary';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({ Link: ({ children }: { children: unknown }) => children }));
jest.mock('@/account/dao/squadraCuoreDao', () => ({
  leggiSquadre: jest.fn(),
  leggiSquadraCuore: jest.fn(),
  salvaSquadraCuore: jest.fn(),
}));

const squadre = jest.mocked(leggiSquadre);
const squadraCuore = jest.mocked(leggiSquadraCuore);
const salva = jest.mocked(salvaSquadraCuore);

const ELENCO = [
  { id: 13, nome: 'Cavese' },
  { id: 12, nome: 'Sarnese' },
  { id: 11, nome: 'Solofra' },
];
const MESSAGGIO_SQUADRA = 'Seleziona una squadra del cuore dall’elenco';

jest.setTimeout(15000);
beforeEach(() => jest.resetAllMocks());

async function apri(salvata?: number, origine?: 'registrazione' | 'profilo') {
  squadre.mockResolvedValue(ELENCO);
  squadraCuore.mockResolvedValue(salvata);
  const onSalvata = jest.fn();
  await render(<SceltaSquadraBoundary origine={origine} onSalvata={onSalvata} />);
  await screen.findByRole('radio', { name: 'Solofra' });
  return onSalvata;
}

const premiSalva = () => fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
const selezionata = (nome: string) =>
  screen.getByRole('radio', { name: nome }).props.accessibilityState?.checked;

test('mostra l’elenco delle squadre di Serie D come nel mockup', async () => {
  await apri(undefined, 'registrazione');

  expect(screen.getByText('Squadra del cuore')).toBeTruthy();
  expect(screen.getByText('Passo 2 di 2: scegli la squadra da seguire')).toBeTruthy();
  expect(screen.getByText('Squadre di Serie D')).toBeTruthy();
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  expect(screen.getAllByRole('radio').some((radio) => radio.props.accessibilityState?.checked)).toBe(false);
});

test('fuori dalla registrazione il sottotitolo non indica il passo', async () => {
  await apri(undefined, 'profilo');

  expect(screen.queryByText(/Passo 2 di 2/)).toBeNull();
  expect(screen.getByText('Scegli la squadra da seguire')).toBeTruthy();
});

test('TC_1.5_1 "Salva" senza squadra → messaggio, niente salvato', async () => {
  const onSalvata = await apri();

  await premiSalva();

  expect(await screen.findByText(MESSAGGIO_SQUADRA)).toBeTruthy();
  expect(salva).not.toHaveBeenCalled();
  expect(onSalvata).not.toHaveBeenCalled();

  // scegliendo una squadra il messaggio sparisce
  await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
  expect(screen.queryByText(MESSAGGIO_SQUADRA)).toBeNull();
});

test('TC_1.5_2 nessuna squadra salvata, sceglie Solofra e "Salva" → salvata', async () => {
  salva.mockResolvedValueOnce();
  const onSalvata = await apri(undefined, 'registrazione');

  await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
  expect(selezionata('Solofra')).toBe(true);
  await premiSalva();

  expect(salva).toHaveBeenCalledWith(11);
  expect(onSalvata).toHaveBeenCalledTimes(1);
});

test('TC_1.5_3 Sarnese già salvata compare selezionata; sceglie Solofra → la sostituisce', async () => {
  salva.mockResolvedValueOnce();
  const onSalvata = await apri(12, 'profilo');

  expect(selezionata('Sarnese')).toBe(true);
  await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
  expect(selezionata('Sarnese')).toBe(false);
  expect(selezionata('Solofra')).toBe(true);
  await premiSalva();

  expect(salva).toHaveBeenCalledWith(11);
  expect(onSalvata).toHaveBeenCalledTimes(1);
});

test('errore tecnico → messaggio che invita a riprovare, resta sulla schermata', async () => {
  salva.mockRejectedValueOnce(new Error('rete assente'));
  const onSalvata = await apri(12);

  await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
  await premiSalva();

  expect(await screen.findByText('Salvataggio non riuscito. Riprova più tardi.')).toBeTruthy();
  expect(onSalvata).not.toHaveBeenCalled();
});

test('lettura delle squadre fallita → messaggio e "Riprova"', async () => {
  squadre.mockRejectedValueOnce(new Error('rete assente')).mockResolvedValue(ELENCO);
  squadraCuore.mockResolvedValue(undefined);
  await render(<SceltaSquadraBoundary onSalvata={jest.fn()} />);

  expect(await screen.findByText('Impossibile caricare le squadre di Serie D.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await screen.findByRole('radio', { name: 'Solofra' })).toBeTruthy();
});

test('sigla dell’avatar come nel mockup', () => {
  expect(siglaSquadra('Virtus Valle')).toBe('VV');
  expect(siglaSquadra('Solofra')).toBe('SO');
  expect(siglaSquadra('Atletico Montecorvo')).toBe('AM');
});
