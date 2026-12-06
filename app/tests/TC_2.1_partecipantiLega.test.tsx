// Pagina della nuova lega (UC-FD-01 passo 6, card US_FD_03): mario.rossi92 è
// l'unico partecipante, come Presidente (oracolo di TC_2.1_10).
import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode } from 'react';

import PaginaLegaBoundary from '@/leghe/boundary/PaginaLegaBoundary';
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';
import { leggiPartecipanti } from '@/leghe/dao/legaDao';

type Risposta = { data: unknown; error: Error | null };
const mockRisposte: Record<string, Risposta> = {};
const mockFiltro = jest.fn();

jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ idLega: 'lega-irpinia' }),
}));
jest.mock('@/leghe/control/ConsultazioneLegaControl', () => ({
  ConsultazioneLegaControl: { consulta: jest.fn() },
}));
jest.mock('@/leghe/dao/legaDao', () => ({ leggiPartecipanti: jest.fn() }));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (tabella: string) => ({
      select: () => ({
        eq: async (colonna: string, valore: string) => {
          mockFiltro(tabella, colonna, valore);
          return mockRisposte[tabella];
        },
      }),
    }),
  },
}));

const membri = jest.mocked(leggiPartecipanti);
const daoVero = jest.requireActual<typeof import('@/leghe/dao/legaDao')>('@/leghe/dao/legaDao');
const MARIO = { id: 'mario', nomeUtente: 'mario.rossi92', presidente: true };

jest.setTimeout(15000);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(ConsultazioneLegaControl.consulta).mockResolvedValue({
    ok: true,
    dati: [{ id: 'lega-irpinia', nome: 'Lega dell’Irpinia', presidente: true }],
  });
});

test('TC_2.1_10 la nuova lega mostra mario.rossi92 come unico partecipante, Presidente', async () => {
  membri.mockResolvedValue([MARIO]);

  await render(<PaginaLegaBoundary />);

  expect(await screen.findByText('Chi partecipa (1)')).toBeTruthy();
  expect(screen.getByText('mario.rossi92 · Presidente di Lega')).toBeTruthy();
  expect(screen.queryByText(/Fanta-Allenatore/)).toBeNull();
  expect(membri).toHaveBeenCalledWith('lega-irpinia');
});

test('lettura fallita → messaggio e "Riprova"', async () => {
  membri.mockRejectedValueOnce(new Error('rete assente')).mockResolvedValue([MARIO]);
  await render(<PaginaLegaBoundary />);

  expect(await screen.findByText('Impossibile caricare i partecipanti.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Riprova' }));

  expect(await screen.findByText('mario.rossi92 · Presidente di Lega')).toBeTruthy();
});

test('DAO → unisce ruoli e nomi della lega, il Presidente per primo', async () => {
  mockRisposte.partecipazione = {
    data: [
      { utente_id: 'anna', ruolo: 'fanta_allenatore' },
      { utente_id: 'mario', ruolo: 'presidente' },
    ],
    error: null,
  };
  mockRisposte.classifica_di_lega = {
    data: [
      { utente_id: 'mario', nome_utente: 'mario.rossi92' },
      { utente_id: 'anna', nome_utente: 'anna.verdi' },
    ],
    error: null,
  };

  await expect(daoVero.leggiPartecipanti('lega-irpinia')).resolves.toEqual([
    MARIO,
    { id: 'anna', nomeUtente: 'anna.verdi', presidente: false },
  ]);
  expect(mockFiltro).toHaveBeenCalledWith('partecipazione', 'lega_id', 'lega-irpinia');
  expect(mockFiltro).toHaveBeenCalledWith('classifica_di_lega', 'lega_id', 'lega-irpinia');
});

test('DAO → un errore di lettura arriva a chi chiama', async () => {
  mockRisposte.partecipazione = { data: [], error: null };
  mockRisposte.classifica_di_lega = { data: null, error: new Error('rete assente') };

  await expect(daoVero.leggiPartecipanti('lega-irpinia')).rejects.toThrow('rete assente');
});
