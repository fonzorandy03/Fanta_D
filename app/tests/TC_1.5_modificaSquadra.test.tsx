// US_FD_13: modifica della squadra del cuore dal Profilo (FD-RF-13, UC-FD-04
// flusso 1.b, mockup FD-MU-3 e FD-MU-4). Control e validazione sono veri, si
// simula solo squadraCuoreDao. Risultati attesi da TCS §1.1.5 e TP §11.1.5.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import SceltaSquadraBoundary from '@/account/boundary/SceltaSquadraBoundary';
import SquadraCuoreProfilo from '@/account/boundary/SquadraCuoreProfilo';
import { GestioneSquadraControl, MESSAGGIO_CARICAMENTO } from '@/account/control/GestioneSquadraControl';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => {
  const { cloneElement, useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    // il Link passa l'href al figlio, così il test può leggerlo
    Link: ({ children, href }: { children: React.ReactElement; href: string }) =>
      cloneElement(children, { href } as object),
    useFocusEffect: (effetto: () => void | (() => void)) => useEffect(effetto, [effetto]),
  };
});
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
const SARNESE = 12;
const SOLOFRA = 11;
const MESSAGGIO_SQUADRA = 'Seleziona una squadra del cuore dall’elenco';
const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';

jest.setTimeout(15000);
beforeEach(() => {
  jest.resetAllMocks();
  squadre.mockResolvedValue(ELENCO);
});

// precondizione TCS: mario.rossi92 ha già salvato la Sarnese ed è nella sezione del profilo
async function apriDalProfilo() {
  squadraCuore.mockResolvedValue(SARNESE);
  const onSalvata = jest.fn();
  await render(<SceltaSquadraBoundary origine="profilo" onSalvata={onSalvata} />);
  await screen.findByRole('radio', { name: 'Solofra' });
  return onSalvata;
}

const premiSalva = () => fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
const selezionata = (nome: string) =>
  screen.getByRole('radio', { name: nome }).props.accessibilityState?.checked;

describe('scheda "Squadra del cuore" del Profilo (FD-MU-4)', () => {
  test('mostra la squadra salvata e "Modifica" verso la scelta dal profilo', async () => {
    squadraCuore.mockResolvedValue(SARNESE);
    await render(<SquadraCuoreProfilo />);

    expect(await screen.findByText('Sarnese')).toBeTruthy();
    expect(screen.getByText('Squadra del cuore')).toBeTruthy();
    // l'avatar è decorativo: è nascosto ai lettori di schermo
    expect(screen.getByText('SA', { includeHiddenElements: true })).toBeTruthy();
    const modifica = screen.getByRole('link', { name: 'Modifica squadra del cuore' });
    expect(modifica.props.href).toBe('/squadra-cuore?origine=profilo');
  });

  test('senza squadra salvata mostra solo "Squadra del cuore" e "Modifica"', async () => {
    squadraCuore.mockResolvedValue(undefined);
    await render(<SquadraCuoreProfilo />);

    await waitFor(() => expect(squadraCuore).toHaveBeenCalled());
    await act(async () => {});

    expect(screen.getByText('Squadra del cuore')).toBeTruthy();
    expect(screen.getByText('Modifica')).toBeTruthy();
    expect(ELENCO.some((squadra) => screen.queryByText(squadra.nome))).toBe(false);
  });

  test('lettura fallita → messaggio di errore nella scheda, "Modifica" resta disponibile', async () => {
    squadraCuore.mockRejectedValue(new Error('rete assente'));
    await render(<SquadraCuoreProfilo />);

    expect(await screen.findByRole('alert')).toHaveTextContent(MESSAGGIO_CARICAMENTO);
    expect(screen.getByText('Squadra del cuore')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Modifica squadra del cuore' })).toBeTruthy();
  });
});

describe('GestioneSquadraControl.caricaSquadraCuore', () => {
  test('restituisce la squadra salvata', async () => {
    squadraCuore.mockResolvedValue(SARNESE);
    await expect(GestioneSquadraControl.caricaSquadraCuore()).resolves.toEqual({
      ok: true,
      squadra: { id: SARNESE, nome: 'Sarnese' },
    });
  });

  test('nessuna squadra salvata → nessuna squadra', async () => {
    squadraCuore.mockResolvedValue(undefined);
    await expect(GestioneSquadraControl.caricaSquadraCuore()).resolves.toEqual({ ok: true, squadra: undefined });
  });

  test('lettura fallita → messaggio per l’utente', async () => {
    squadraCuore.mockRejectedValue(new Error('rete assente'));
    await expect(GestioneSquadraControl.caricaSquadraCuore()).resolves.toEqual({
      ok: false,
      errore: MESSAGGIO_CARICAMENTO,
    });
  });
});

describe('modifica dalla schermata di scelta (FD-MU-3)', () => {
  test('1.b2 la squadra salvata compare già selezionata, le altre no', async () => {
    await apriDalProfilo();

    expect(selezionata('Sarnese')).toBe(true);
    expect(selezionata('Solofra')).toBe(false);
    expect(selezionata('Cavese')).toBe(false);
  });

  test('TC_1.5_1 Sarnese salvata, deseleziona e "Salva" → messaggio, niente salvato', async () => {
    const onSalvata = await apriDalProfilo();

    // un secondo tocco sulla squadra selezionata la deseleziona
    await fireEvent.press(screen.getByRole('radio', { name: 'Sarnese' }));
    expect(screen.getAllByRole('radio').some((radio) => radio.props.accessibilityState?.checked)).toBe(false);
    await premiSalva();

    expect(await screen.findByText(MESSAGGIO_SQUADRA)).toBeTruthy();
    expect(salva).not.toHaveBeenCalled();
    expect(onSalvata).not.toHaveBeenCalled();

    // 4.a2: sceglie di nuovo una squadra, il messaggio sparisce
    await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
    expect(screen.queryByText(MESSAGGIO_SQUADRA)).toBeNull();
  });

  test('TC_1.5_3 Sarnese salvata, sceglie Solofra e "Salva" → Solofra sostituisce la Sarnese', async () => {
    salva.mockResolvedValueOnce();
    const onSalvata = await apriDalProfilo();

    await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
    expect(selezionata('Sarnese')).toBe(false);
    expect(selezionata('Solofra')).toBe(true);
    await premiSalva();

    expect(salva).toHaveBeenCalledTimes(1);
    expect(salva).toHaveBeenCalledWith(SOLOFRA);
    expect(onSalvata).toHaveBeenCalledTimes(1);
  });

  test('5.a1 salvataggio fallito → messaggio che invita a riprovare, profilo invariato', async () => {
    salva.mockRejectedValueOnce(new Error('rete assente'));
    const onSalvata = await apriDalProfilo();

    await fireEvent.press(screen.getByRole('radio', { name: 'Solofra' }));
    await premiSalva();

    expect(await screen.findByText(MESSAGGIO_SALVATAGGIO)).toBeTruthy();
    expect(onSalvata).not.toHaveBeenCalled();
    // resta sulla schermata con la scelta fatta, per riprovare
    expect(selezionata('Solofra')).toBe(true);
  });
});
