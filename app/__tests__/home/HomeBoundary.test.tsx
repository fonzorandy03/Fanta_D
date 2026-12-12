import { fireEvent, render, screen } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { type ReactNode } from 'react';

import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import { useCalendarioCasalingo, type CalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import { MESSAGGI_CALENDARIO } from '@/dati-sportivi/validazione/calendario';
import HomeBoundary from '@/leghe/boundary/HomeBoundary';
import { ConsultazioneLegaControl, type LegaPartecipata } from '@/leghe/control/ConsultazioneLegaControl';
import { DashboardHomeControl, type DatiGiornate } from '@/leghe/control/DashboardHomeControl';
import { MESSAGGI_HOME } from '@/leghe/validazione/dashboardHome';

let mockIdLega: string | null = null;

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({
  Link: jest.fn(({ children }: { children: ReactNode }) => children),
  useIsFocused: () => true,
}));
jest.mock('@/hooks/use-lega-corrente', () => ({
  useLegaCorrente: () => ({ idLega: mockIdLega, impostaLega: jest.fn() }),
}));
jest.mock('@/account/control/GestioneProfiloControl', () => ({
  GestioneProfiloControl: { caricaProfilo: jest.fn() },
}));
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({
  ConsultazioneLegaControl: { consultaMieLeghe: jest.fn() },
}));
jest.mock('@/leghe/control/DashboardHomeControl', () => ({
  DashboardHomeControl: { caricaPosizione: jest.fn(), caricaGiornate: jest.fn() },
}));
// il calendario delle partite casalinghe (US_FD_09) ha i suoi test: qui se ne simula lo stato
jest.mock('@/dati-sportivi/boundary/useCalendarioCasalingo', () => ({ useCalendarioCasalingo: jest.fn() }));

// la campanella delle notifiche (US_FD_39) ha i suoi test: qui non serve
jest.mock('@/notifiche/boundary/CampanellaNotifiche', () => ({ CampanellaNotifiche: () => null }));

jest.setTimeout(15000);

const LEGA: LegaPartecipata = { id: 'lega-1', nome: 'Lega degli amici', girone: 'Girone H', partecipanti: 5, presidente: true };
const ALTRA: LegaPartecipata = { id: 'lega-2', nome: 'Lega Irpinia', girone: 'Girone H', partecipanti: 3, presidente: false };

const PRONTO: CalendarioCasalingo = {
  stato: 'pronto',
  squadra: { id: 3, nome: 'Virtus Valle' },
  mese: { anno: 2026, mese: 10 },
  partiteMese: [],
  meseInCaricamento: false,
  prossime: [
    { id: 7, numeroGiornata: 11, dataOra: new Date(2026, 10, 22, 14, 30).toISOString(), avversaria: 'Porto Adriatico FC' },
    { id: 8, numeroGiornata: 13, dataOra: new Date(2026, 11, 6, 14, 30).toISOString(), avversaria: 'Sarnese' },
  ],
};

const GIORNATE: DatiGiornate = {
  risultato: {
    numeroGiornata: 10,
    idScheda: 's10',
    squadraCasa: 'Atletico Montecorvo',
    squadraOspite: 'Polisportiva Sele',
    golCasa: 2,
    golOspite: 1,
    puntiScheda: 10.5,
  },
  ultimi: [
    { numeroGiornata: 8, punti: 18 },
    { numeroGiornata: 9, punti: 12.5 },
    { numeroGiornata: 10, punti: 21.5 },
  ],
  giornataInCorso: 11,
};

const control = jest.mocked(DashboardHomeControl);
const calendarioSimulato = jest.mocked(useCalendarioCasalingo);
const riprovaCalendario = jest.fn();
const hrefs = () => jest.mocked(Link).mock.calls.map(([proprieta]) => proprieta.href);

function prepara({
  leghe = [LEGA],
  calendario = PRONTO,
  posizione = 1 as number | null,
  giornate = GIORNATE,
}: { leghe?: LegaPartecipata[]; calendario?: CalendarioCasalingo; posizione?: number | null; giornate?: DatiGiornate } = {}) {
  jest.mocked(GestioneProfiloControl.caricaProfilo).mockResolvedValue({
    ok: true,
    dati: { id: 'u', nomeUtente: 'Raffaele', email: 'r@example.com' },
  });
  jest.mocked(ConsultazioneLegaControl.consultaMieLeghe).mockResolvedValue({ ok: true, dati: leghe });
  calendarioSimulato.mockReturnValue({ ...calendario, vaiAlMese: jest.fn(), riprova: riprovaCalendario });
  control.caricaPosizione.mockResolvedValue({ stato: 'pronta', dati: posizione });
  control.caricaGiornate.mockResolvedValue({ stato: 'pronta', dati: giornate });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockIdLega = null;
});

test('mostra le sezioni nell’ordine del mockup FD-MU-6, con i dati', async () => {
  prepara();
  await render(<HomeBoundary />);

  expect(await screen.findByText('Atletico Montecorvo')).toBeTruthy();
  expect(screen.getAllByRole('header').map((titolo) => titolo.props.children)).toEqual([
    'Il fantacalcio della Serie D',
    'Risultato della giornata',
    'Accesso rapido',
    'Ultimi incontri della lega',
    'Le mie leghe',
  ]);

  // intestazione: la prossima partita è la prima del calendario
  expect(screen.getByText('Ciao, Raffaele')).toBeTruthy();
  expect(screen.getByLabelText('FantaD')).toBeTruthy();
  expect(screen.getByText('Prossima partita in casa · dom 22 nov, 14:30')).toBeTruthy();
  expect(screen.getByLabelText('Virtus Valle contro Porto Adriatico FC')).toBeTruthy();
  expect(screen.queryByLabelText('Virtus Valle contro Sarnese')).toBeNull();
  expect(screen.getByLabelText('1° in classifica')).toBeTruthy();
  expect(screen.getByTestId('spazio-pallone')).toBeTruthy();

  // risultato della giornata
  expect(screen.getByText('Giornata 10 · Girone H')).toBeTruthy();
  expect(screen.getByText('Punteggi pubblicati')).toBeTruthy();
  // gli avatar sono decorativi: i lettori di schermo li saltano
  expect(screen.getByText('AM', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('PS', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('2 — 1')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'La tua scheda, 10,5 punti' })).toBeTruthy();

  // accesso rapido
  expect(screen.getByRole('link', { name: 'Schede, Giornata 11' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Classifica, Di lega' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'In casa, Virtus Valle' })).toBeTruthy();

  // ultimi incontri e leghe
  expect(screen.getByLabelText('Giornata 8, 18 punti')).toBeTruthy();
  expect(screen.getByLabelText('Giornata 9, 12,5 punti')).toBeTruthy();
  expect(screen.getByLabelText('Giornata 10, 21,5 punti')).toBeTruthy();
  expect(screen.getByText('Girone H · 5 partecipanti')).toBeTruthy();
  expect(screen.getByText('+ Crea nuova lega')).toBeTruthy();

  expect(hrefs()).toEqual(expect.arrayContaining([
    '/classifica',
    '/schede',
    '/partite-in-casa',
    '/crea-lega',
    { pathname: '/scheda/[id]/punteggio', params: { id: 's10' } },
    { pathname: '/lega/[idLega]', params: { idLega: 'lega-1' } },
  ]));
  expect(control.caricaPosizione).toHaveBeenCalledWith('lega-1');
  expect(control.caricaGiornate).toHaveBeenCalledWith('lega-1');
});

test('non ci sono "Gestione lega" né la sezione "Partite in casa": il calendario si apre dalla tessera', async () => {
  prepara();
  await render(<HomeBoundary />);
  await screen.findByText('Atletico Montecorvo');

  expect(screen.queryByText('Gestione lega')).toBeNull();
  expect(screen.queryByText('Solo Presidente')).toBeNull();
  expect(screen.queryByText('Partite in casa')).toBeNull();
  expect(screen.queryByTestId('sezione-partite-in-casa')).toBeNull();
  expect(screen.queryByText('Apri il calendario')).toBeNull();
  expect(jest.mocked(Link).mock.calls.find(([proprieta]) => proprieta.href === '/partite-in-casa')).toBeTruthy();
});

test('senza partite in casa in programma lo dice', async () => {
  prepara({ calendario: { ...PRONTO, prossime: [] } });
  await render(<HomeBoundary />);

  expect(await screen.findByText(MESSAGGI_HOME.nessunaPartita)).toBeTruthy();
  expect(screen.getByText('Prossima partita in casa')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'In casa, Virtus Valle' })).toBeTruthy();
});

test('senza squadra del cuore invita a sceglierla', async () => {
  prepara({ calendario: { stato: 'senza_squadra' } });
  await render(<HomeBoundary />);

  expect(await screen.findByText(`${MESSAGGI_HOME.scegliSquadra} ›`)).toBeTruthy();
  expect(hrefs()).toContain('/squadra-cuore');
  // la tessera porta comunque al calendario, che spiega cosa fare
  expect(screen.getByRole('link', { name: 'In casa, Scegli la squadra' })).toBeTruthy();
});

test('prima della prima giornata pubblicata la posizione è "–"', async () => {
  prepara({ posizione: null, giornate: { risultato: null, ultimi: [], giornataInCorso: 1 } });
  await render(<HomeBoundary />);

  expect(await screen.findByLabelText('Posizione in classifica non disponibile')).toBeTruthy();
  expect(screen.getByText('–')).toBeTruthy();
  expect(screen.getAllByText(MESSAGGI_HOME.nessunaGiornata)).toHaveLength(2);
});

test('con più leghe e nessuna aperta chiede di aprirne una', async () => {
  prepara({ leghe: [LEGA, ALTRA] });
  await render(<HomeBoundary />);

  expect(await screen.findByText(MESSAGGI_HOME.scegliLega)).toBeTruthy();
  expect(screen.getByText('–')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Schede, Scegli la lega' })).toBeTruthy();
  expect(screen.queryByText('Ultimi incontri della lega')).toBeNull();
  expect(control.caricaPosizione).not.toHaveBeenCalled();
  expect(control.caricaGiornate).not.toHaveBeenCalled();
});

test('con più leghe usa quella aperta per ultima', async () => {
  mockIdLega = 'lega-2';
  prepara({ leghe: [LEGA, ALTRA] });
  await render(<HomeBoundary />);

  expect(await screen.findByText('Atletico Montecorvo')).toBeTruthy();
  expect(control.caricaGiornate).toHaveBeenCalledWith('lega-2');
});

test('senza leghe resta solo "Le mie leghe"', async () => {
  prepara({ leghe: [] });
  await render(<HomeBoundary />);

  expect(await screen.findByText('Non fai ancora parte di una lega.')).toBeTruthy();
  expect(screen.queryByText('Risultato della giornata')).toBeNull();
  expect(screen.queryByText('Accesso rapido')).toBeNull();
  // la prossima partita della squadra del cuore non dipende dalle leghe
  expect(screen.getByLabelText('Virtus Valle contro Porto Adriatico FC')).toBeTruthy();
  expect(screen.getByLabelText('Posizione in classifica non disponibile')).toBeTruthy();
});

test('mostra il caricamento di ogni sezione', async () => {
  prepara({ calendario: { stato: 'caricamento' } });
  control.caricaGiornate.mockReturnValue(new Promise(() => {}));
  control.caricaPosizione.mockReturnValue(new Promise(() => {}));
  await render(<HomeBoundary />);

  expect(await screen.findByLabelText('Caricamento prossima partita')).toBeTruthy();
  expect(await screen.findByLabelText('Caricamento posizione')).toBeTruthy();
  expect(screen.getAllByLabelText('Caricamento risultati')).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'In casa' })).toBeTruthy();
});

test('se i risultati non si leggono, "Riprova" rilegge solo quella sezione', async () => {
  prepara();
  control.caricaGiornate.mockResolvedValueOnce({ stato: 'errore', messaggio: MESSAGGI_HOME.giornate });
  await render(<HomeBoundary />);

  expect(await screen.findAllByText(MESSAGGI_HOME.giornate)).toHaveLength(2);
  expect(screen.getByLabelText('Virtus Valle contro Porto Adriatico FC')).toBeTruthy();

  await fireEvent.press(screen.getAllByRole('button', { name: 'Riprova' })[0]);

  expect(await screen.findByText('Atletico Montecorvo')).toBeTruthy();
  expect(control.caricaGiornate).toHaveBeenCalledTimes(2);
  expect(control.caricaPosizione).toHaveBeenCalledTimes(1);
  expect(riprovaCalendario).not.toHaveBeenCalled();
});

test('se il calendario non si legge, l’intestazione mostra l’errore e "Riprova" lo ricarica', async () => {
  prepara({ calendario: { stato: 'errore', messaggio: MESSAGGI_CALENDARIO.nonDisponibile } });
  await render(<HomeBoundary />);

  expect(await screen.findByText(MESSAGGI_CALENDARIO.nonDisponibile)).toBeTruthy();
  expect(await screen.findByText('Atletico Montecorvo')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(riprovaCalendario).toHaveBeenCalledTimes(1);
  expect(control.caricaGiornate).toHaveBeenCalledTimes(1);
});

test('se le leghe non si leggono, mostra l’errore con "Riprova"', async () => {
  prepara();
  jest.mocked(ConsultazioneLegaControl.consultaMieLeghe)
    .mockResolvedValueOnce({ ok: false, errore: 'Impossibile caricare le leghe.' });
  await render(<HomeBoundary />);

  expect(await screen.findByText('Impossibile caricare le leghe.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));
  expect(await screen.findByText('Lega degli amici')).toBeTruthy();
});
