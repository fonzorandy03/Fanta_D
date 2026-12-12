// US_FD_09: calendario delle partite in casa (FD-RF-09, UC-FD-04, mockup
// FD-MU-6 Home e FD-MU-20 "Partite in casa"). Boundary, Control e hook sono
// veri; si simulano i DAO. Le due schermate restano montate insieme alla
// scelta della squadra, come le tab, per provare che il calendario segue la
// squadra del cuore attuale senza riavviare l'app.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import SceltaSquadraBoundary from '@/account/boundary/SceltaSquadraBoundary';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';
import CalendarioCasalingoBoundary from '@/dati-sportivi/boundary/CalendarioCasalingoBoundary';
import { leggiPartiteInCasa, leggiProssimePartiteInCasa } from '@/dati-sportivi/dao/calendarioDao';
import type { PartitaInCasa } from '@/dati-sportivi/validazione/calendario';
import HomeBoundary from '@/leghe/boundary/HomeBoundary';

let mockInPrimoPiano = true;

jest.mock('@/global.css', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
}));
jest.mock('expo-router', () => {
  const { cloneElement, useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    Link: ({ children, href }: { children: React.ReactElement; href: string }) =>
      cloneElement(children, { href } as object),
    useFocusEffect: (effetto: () => void | (() => void)) => useEffect(effetto, [effetto]),
    useIsFocused: () => mockInPrimoPiano,
  };
});
jest.mock('@/hooks/use-lega-corrente', () => ({ useLegaCorrente: () => ({ idLega: null }) }));
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({
  ConsultazioneLegaControl: {
    consulta: jest.fn().mockResolvedValue({ ok: true, dati: [] }),
    consultaMieLeghe: jest.fn().mockResolvedValue({ ok: true, dati: [] }),
  },
}));
// classifica e risultati della Home (US_FD_33) hanno i loro test
jest.mock('@/leghe/control/DashboardHomeControl', () => ({
  DashboardHomeControl: { caricaPosizione: jest.fn(), caricaGiornate: jest.fn() },
}));
jest.mock('@/account/control/GestioneProfiloControl', () => ({
  GestioneProfiloControl: { caricaProfilo: jest.fn().mockResolvedValue({ ok: true, dati: { nomeUtente: 'mario.rossi92' } }) },
}));
jest.mock('@/account/dao/squadraCuoreDao', () => ({
  leggiSquadre: jest.fn(),
  leggiSquadraCuore: jest.fn(),
  salvaSquadraCuore: jest.fn(),
}));
jest.mock('@/dati-sportivi/dao/calendarioDao', () => ({
  leggiPartiteInCasa: jest.fn(),
  leggiProssimePartiteInCasa: jest.fn(),
}));

const squadre = jest.mocked(leggiSquadre);
const squadraCuore = jest.mocked(leggiSquadraCuore);
const salva = jest.mocked(salvaSquadraCuore);
const partiteMese = jest.mocked(leggiPartiteInCasa);
const prossime = jest.mocked(leggiProssimePartiteInCasa);

const SOLOFRA = 11;
const SARNESE = 12;
const MONTECORVO = 14;
const ELENCO = [
  { id: 14, nome: 'Atletico Montecorvo' },
  { id: SARNESE, nome: 'Sarnese' },
  { id: SOLOFRA, nome: 'Solofra' },
];

const partita = (id: number, giornata: number, dataOra: Date, avversaria: string): PartitaInCasa => ({
  id,
  numeroGiornata: giornata,
  dataOra: dataOra.toISOString(),
  avversaria,
});

// calendario di prova: ora locale, "adesso" è il 10 novembre 2026
const CALENDARIO: Record<number, PartitaInCasa[]> = {
  [SOLOFRA]: [
    partita(1, 12, new Date(2026, 10, 22, 14, 30), 'Sarnese'),
    partita(2, 14, new Date(2026, 11, 6, 14, 30), 'Cavese'),
  ],
  [SARNESE]: [partita(3, 12, new Date(2026, 10, 29, 15, 0), 'Atletico Montecorvo')],
  [MONTECORVO]: [],
};

const MESSAGGIO_SENZA_SQUADRA = 'Scegli la tua squadra del cuore per vedere le sue partite in casa';
const MESSAGGIO_NON_DISPONIBILE = 'Calendario non disponibile. Riprova più tardi.';

let squadraSalvata: number | undefined;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({
    now: new Date(2026, 10, 10, 12, 0),
    doNotFake: [
      'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
      'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
      'requestIdleCallback', 'cancelIdleCallback', 'performance', 'hrtime',
    ],
  });
  mockInPrimoPiano = true;
  squadraSalvata = SOLOFRA;
  squadre.mockResolvedValue(ELENCO);
  squadraCuore.mockImplementation(async () => squadraSalvata);
  salva.mockImplementation(async (id) => {
    squadraSalvata = id;
  });
  partiteMese.mockImplementation(async (id, da, a) =>
    (CALENDARIO[id] ?? []).filter((p) => new Date(p.dataOra) >= da && new Date(p.dataOra) < a),
  );
  prossime.mockImplementation(async (id, da, limite) =>
    (CALENDARIO[id] ?? []).filter((p) => new Date(p.dataOra) >= da).slice(0, limite),
  );
  jest.requireMock('@/leghe/control/ConsultazioneLegaControl').ConsultazioneLegaControl.consulta
    .mockResolvedValue({ ok: true, dati: [] });
  jest.requireMock('@/leghe/control/ConsultazioneLegaControl').ConsultazioneLegaControl.consultaMieLeghe
    .mockResolvedValue({ ok: true, dati: [] });
  jest.requireMock('@/account/control/GestioneProfiloControl').GestioneProfiloControl.caricaProfilo
    .mockResolvedValue({ ok: true, dati: { nomeUtente: 'mario.rossi92' } });
});
afterEach(() => jest.useRealTimers());

jest.setTimeout(15000);

// Home con la grafica del mockup FD-MU-6 (card US_FD_33): la prossima partita
// in casa è nell'intestazione ("Solofra VS Sarnese", data nell'etichetta) e il
// calendario completo si apre dalla tessera "In casa"; la sezione "Partite in
// casa" non è nella Home.
const header = () => screen.getByTestId('prossima-partita-in-casa');
const partitaInHeader = (casa: string, ospite: string) => within(header()).getByLabelText(`${casa} contro ${ospite}`);
const INVITO_SQUADRA = 'Scegli la squadra del cuore ›';
const NESSUNA_PARTITA = 'Nessuna partita in casa in programma';

describe('Home (FD-MU-6)', () => {
  test('mostra la prossima partita in casa nell’intestazione, senza la sezione del calendario', async () => {
    await render(<HomeBoundary />);

    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());
    expect(within(header()).getByText('Prossima partita in casa · dom 22 nov, 14:30')).toBeTruthy();
    // solo la prossima: le altre partite sono nel calendario completo
    expect(screen.queryByLabelText('Solofra contro Cavese')).toBeNull();
    expect(screen.queryByTestId('sezione-partite-in-casa')).toBeNull();
    expect(screen.queryByText('Partite in casa')).toBeNull();
  });

  test('squadra senza partite future → l’intestazione lo dice', async () => {
    squadraSalvata = MONTECORVO;
    await render(<HomeBoundary />);

    await waitFor(() => expect(within(header()).getByText(NESSUNA_PARTITA)).toBeTruthy());
    expect(within(header()).getByText('Prossima partita in casa')).toBeTruthy();
  });

  test('senza squadra del cuore → invito a sceglierla', async () => {
    squadraSalvata = undefined;
    await render(<HomeBoundary />);

    await waitFor(() => expect(within(header()).getByText(INVITO_SQUADRA)).toBeTruthy());
    expect(within(header()).getByRole('link', { name: INVITO_SQUADRA }).props.href).toBe('/squadra-cuore');
  });

  test('errore di rete → messaggio e "Riprova" che ricarica', async () => {
    squadraCuore.mockRejectedValueOnce(new Error('rete assente'));
    await render(<HomeBoundary />);

    await waitFor(() => expect(within(header()).getByText(MESSAGGIO_NON_DISPONIBILE)).toBeTruthy());

    await fireEvent.press(within(header()).getByRole('button', { name: 'Riprova' }));
    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());
  });

  test('la tessera "In casa" porta al calendario completo', async () => {
    jest.requireMock('@/leghe/control/ConsultazioneLegaControl').ConsultazioneLegaControl.consultaMieLeghe
      .mockResolvedValue({
        ok: true,
        dati: [{ id: 'l1', nome: 'Lega Irpinia', girone: 'Girone H', partecipanti: 3, presidente: false }],
      });
    const dashboard = jest.requireMock('@/leghe/control/DashboardHomeControl').DashboardHomeControl;
    dashboard.caricaPosizione.mockResolvedValue({ stato: 'pronta', dati: null });
    dashboard.caricaGiornate.mockResolvedValue({ stato: 'pronta', dati: { risultato: null, ultimi: [], giornataInCorso: null } });
    await render(<HomeBoundary />);

    const tessera = await screen.findByRole('link', { name: 'In casa, Solofra' });
    expect(tessera.props.href).toBe('/partite-in-casa');
  });
});

describe('schermata "Partite in casa" (FD-MU-20)', () => {
  test('mese corrente con i giorni delle partite segnati e l’elenco', async () => {
    await render(<CalendarioCasalingoBoundary />);

    expect(await screen.findByText('Novembre 2026')).toBeTruthy();
    expect(screen.getByText('Solofra')).toBeTruthy(); // sottotitolo con la squadra
    expect(
      screen.getByLabelText('domenica 22 novembre, partita in casa contro Sarnese'),
    ).toBeTruthy();
    expect(screen.getByTestId('giorno-con-partita-22')).toBeTruthy();
    expect(screen.queryByTestId('giorno-con-partita-6')).toBeNull(); // 6 dicembre è nel mese dopo
    expect(screen.getByText('Solofra – Sarnese')).toBeTruthy();
  });

  test('le frecce cambiano mese e mostrano le partite di quel mese', async () => {
    await render(<CalendarioCasalingoBoundary />);
    await screen.findByText('Novembre 2026');

    await fireEvent.press(screen.getByRole('button', { name: 'Mese successivo' }));
    expect(await screen.findByText('Dicembre 2026')).toBeTruthy();
    expect(await screen.findByText('Solofra – Cavese')).toBeTruthy();
    expect(screen.getByTestId('giorno-con-partita-6')).toBeTruthy();
    expect(screen.queryByText('Solofra – Sarnese')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Mese successivo' }));
    expect(await screen.findByText('Nessuna partita in casa in programma per Solofra')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Mese precedente' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Mese precedente' }));
    expect(await screen.findByText('Solofra – Sarnese')).toBeTruthy();
  });

  test('senza squadra del cuore → messaggio e pulsante verso la scelta', async () => {
    squadraSalvata = undefined;
    await render(<CalendarioCasalingoBoundary />);

    expect(await screen.findByText(MESSAGGIO_SENZA_SQUADRA)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Scegli la squadra' }).props.href).toBe('/squadra-cuore');
  });

  test('errore → messaggio e "Riprova"', async () => {
    squadraCuore.mockRejectedValueOnce(new Error('rete assente'));
    await render(<CalendarioCasalingoBoundary />);

    expect(await screen.findByText(MESSAGGIO_NON_DISPONIBILE)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));
    expect(await screen.findByText('Novembre 2026')).toBeTruthy();
  });
});

// le tab restano montate: la Home e il Profilo (scelta della squadra) vivono insieme
function Tab() {
  return (
    <>
      <HomeBoundary />
      <SceltaSquadraBoundary origine="profilo" onSalvata={jest.fn()} />
    </>
  );
}

const premiSalva = () => fireEvent.press(screen.getByRole('button', { name: 'Salva' }));

describe('il calendario segue la squadra del cuore attuale', () => {
  test('TC_1.5_2: prima scelta dopo la registrazione → la Home mostra le partite di quella squadra', async () => {
    squadraSalvata = undefined;
    await render(<Tab />);
    await waitFor(() => expect(within(header()).getByText(INVITO_SQUADRA)).toBeTruthy());

    await fireEvent.press(await screen.findByRole('radio', { name: 'Sarnese' }));
    await premiSalva();

    await waitFor(() => expect(partitaInHeader('Sarnese', 'Atletico Montecorvo')).toBeTruthy());
    expect(within(header()).getByText('Prossima partita in casa · dom 29 nov, 15:00')).toBeTruthy();
    expect(screen.queryByText(INVITO_SQUADRA)).toBeNull();
  });

  test('TC_1.5_3 esteso: cambio Solofra → Sarnese dal Profilo, senza riavviare l’app', async () => {
    await render(<Tab />);
    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());

    await fireEvent.press(await screen.findByRole('radio', { name: 'Sarnese' }));
    await premiSalva();

    await waitFor(() => expect(partitaInHeader('Sarnese', 'Atletico Montecorvo')).toBeTruthy());
    // mai un mix: nessuna partita della squadra di prima con il nome della nuova
    expect(screen.queryByLabelText('Solofra contro Sarnese')).toBeNull();
    expect(screen.queryByLabelText('Solofra contro Cavese')).toBeNull();
    expect(screen.queryByLabelText('Sarnese contro Cavese')).toBeNull();
  });

  test('cambio verso una squadra senza partite future → l’intestazione lo dice', async () => {
    await render(<Tab />);
    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());

    await fireEvent.press(await screen.findByRole('radio', { name: 'Atletico Montecorvo' }));
    await premiSalva();

    await waitFor(() => expect(within(header()).getByText(NESSUNA_PARTITA)).toBeTruthy());
    expect(screen.queryByLabelText('Solofra contro Sarnese')).toBeNull();
  });

  test('salvataggio fallito (5.a1) → il calendario resta quello di prima', async () => {
    await render(<Tab />);
    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());
    const letture = prossime.mock.calls.length;
    salva.mockRejectedValueOnce(new Error('rete assente'));

    await fireEvent.press(await screen.findByRole('radio', { name: 'Sarnese' }));
    await premiSalva();

    expect(await screen.findByText('Salvataggio non riuscito. Riprova più tardi.')).toBeTruthy();
    expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy();
    expect(within(header()).getByText('Prossima partita in casa · dom 22 nov, 14:30')).toBeTruthy();
    // nessuna rilettura del calendario: la squadra non è cambiata
    expect(prossime.mock.calls.length).toBe(letture);
    expect(screen.queryByLabelText('Sarnese contro Atletico Montecorvo')).toBeNull();
  });

  test('una risposta in ritardo della squadra di prima non sostituisce quella nuova', async () => {
    let rispondiVecchia: (partite: PartitaInCasa[]) => void = () => {};
    prossime.mockImplementationOnce(
      () => new Promise<PartitaInCasa[]>((risolvi) => { rispondiVecchia = risolvi; }),
    );
    await render(<Tab />);
    // la prima lettura (Solofra) è ferma; si cambia squadra intanto
    await waitFor(() => expect(prossime).toHaveBeenCalledTimes(1));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Sarnese' }));
    await premiSalva();
    await waitFor(() => expect(partitaInHeader('Sarnese', 'Atletico Montecorvo')).toBeTruthy());

    await act(async () => rispondiVecchia(CALENDARIO[SOLOFRA]));

    expect(partitaInHeader('Sarnese', 'Atletico Montecorvo')).toBeTruthy();
    expect(screen.queryByLabelText('Solofra contro Sarnese')).toBeNull();
  });

  test('la Home non in primo piano si aggiorna comunque dopo il cambio, al ritorno mostra la nuova squadra', async () => {
    const { rerender } = await render(<Tab />);
    await waitFor(() => expect(partitaInHeader('Solofra', 'Sarnese')).toBeTruthy());

    mockInPrimoPiano = false;
    await rerender(<Tab />);
    await fireEvent.press(await screen.findByRole('radio', { name: 'Sarnese' }));
    await premiSalva();

    mockInPrimoPiano = true;
    await rerender(<Tab />);
    await waitFor(() => expect(partitaInHeader('Sarnese', 'Atletico Montecorvo')).toBeTruthy());
    expect(screen.queryByLabelText('Solofra contro Sarnese')).toBeNull();
  });
});
