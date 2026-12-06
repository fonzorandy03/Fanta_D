// US_FD_09: calendario delle partite in casa (FD-RF-09, UC-FD-04). Il Control
// è vero; si simulano i DAO. Il DAO del calendario si prova con un client
// Supabase finto che registra le chiamate.
import { GestioneSquadraControl } from '@/account/control/GestioneSquadraControl';
import { useVersioneSquadraCuore } from '@/account/control/SquadraCuoreCambiata';
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';
import {
  ConsultazioneCalendarioControl,
  PROSSIME_PARTITE,
} from '@/dati-sportivi/control/ConsultazioneCalendarioControl';
import { leggiPartiteInCasa, leggiProssimePartiteInCasa } from '@/dati-sportivi/dao/calendarioDao';
import { MESSAGGI_CALENDARIO } from '@/dati-sportivi/validazione/calendario';
import { supabase } from '@/lib/supabase';
import { act, renderHook } from '@testing-library/react-native';

jest.mock('@/account/dao/squadraCuoreDao', () => ({
  leggiSquadre: jest.fn(),
  leggiSquadraCuore: jest.fn(),
  salvaSquadraCuore: jest.fn(),
}));
jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

const squadre = jest.mocked(leggiSquadre);
const squadraCuore = jest.mocked(leggiSquadraCuore);
const salva = jest.mocked(salvaSquadraCuore);
const from = jest.mocked(supabase.from) as unknown as jest.Mock;

const ELENCO = [
  { id: 11, nome: 'Solofra' },
  { id: 12, nome: 'Sarnese' },
];
const NOVEMBRE = { anno: 2026, mese: 10 };

// catena di query che registra le chiamate e restituisce `esito` alla fine
function catena(esito: { data: unknown; error: unknown }) {
  const chiamate: [string, unknown[]][] = [];
  const proxy: Record<string, unknown> = {};
  for (const metodo of ['select', 'eq', 'gte', 'lt', 'order', 'limit']) {
    proxy[metodo] = (...argomenti: unknown[]) => {
      chiamate.push([metodo, argomenti]);
      return metodo === 'order' || metodo === 'limit' ? Object.assign(Promise.resolve(esito), proxy) : proxy;
    };
  }
  return { proxy, chiamate };
}

const RIGA = {
  id: 7,
  numero_giornata: 12,
  data_ora: '2026-11-22T13:30:00Z',
  ospite: { nome: 'Sarnese' },
};

beforeEach(() => {
  jest.resetAllMocks();
  squadre.mockResolvedValue(ELENCO);
});

describe('calendarioDao', () => {
  test('partite del mese: solo in casa, da incluso a escluso, per data', async () => {
    const { proxy, chiamate } = catena({ data: [RIGA], error: null });
    from.mockReturnValue(proxy);

    const da = new Date(2026, 10, 1);
    const a = new Date(2026, 11, 1);
    const partite = await leggiPartiteInCasa(11, da, a);

    expect(from).toHaveBeenCalledWith('partita');
    expect(chiamate).toEqual(
      expect.arrayContaining([
        ['eq', ['squadra_casa_id', 11]],
        ['gte', ['data_ora', da.toISOString()]],
        ['lt', ['data_ora', a.toISOString()]],
        ['order', ['data_ora']],
      ]),
    );
    expect(partite).toEqual([
      { id: 7, numeroGiornata: 12, dataOra: '2026-11-22T13:30:00Z', avversaria: 'Sarnese' },
    ]);
  });

  test('l’avversaria può arrivare anche come elenco di un elemento', async () => {
    const { proxy } = catena({ data: [{ ...RIGA, ospite: [{ nome: 'Cavese' }] }], error: null });
    from.mockReturnValue(proxy);

    const [partita] = await leggiPartiteInCasa(11, new Date(2026, 10, 1), new Date(2026, 11, 1));
    expect(partita.avversaria).toBe('Cavese');
  });

  test('prossime partite: da adesso in poi, con il limite', async () => {
    const { proxy, chiamate } = catena({ data: [RIGA], error: null });
    from.mockReturnValue(proxy);

    const adesso = new Date(2026, 10, 10);
    await leggiProssimePartiteInCasa(11, adesso, 5);

    expect(chiamate).toEqual(
      expect.arrayContaining([
        ['eq', ['squadra_casa_id', 11]],
        ['gte', ['data_ora', adesso.toISOString()]],
        ['limit', [5]],
      ]),
    );
    expect(chiamate.some(([metodo]) => metodo === 'lt')).toBe(false);
  });

  test('nessuna partita → elenco vuoto; errore del database → rilanciato', async () => {
    from.mockReturnValue(catena({ data: null, error: null }).proxy);
    await expect(leggiPartiteInCasa(11, new Date(), new Date())).resolves.toEqual([]);

    const errore = { message: 'rete assente' };
    from.mockReturnValue(catena({ data: null, error: errore }).proxy);
    await expect(leggiProssimePartiteInCasa(11, new Date(), 3)).rejects.toBe(errore);
  });
});

describe('ConsultazioneCalendarioControl', () => {
  function datiDelDatabase(righe: unknown[]) {
    from.mockImplementation(() => catena({ data: righe, error: null }).proxy);
  }

  test('con squadra e partite → pronto, con squadra, mese, partite e prossime insieme', async () => {
    squadraCuore.mockResolvedValue(11);
    datiDelDatabase([RIGA]);

    const esito = await ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE, new Date(2026, 10, 10));

    expect(esito).toEqual({
      stato: 'pronto',
      squadra: { id: 11, nome: 'Solofra' },
      mese: NOVEMBRE,
      partiteMese: [{ id: 7, numeroGiornata: 12, dataOra: RIGA.data_ora, avversaria: 'Sarnese' }],
      prossime: [{ id: 7, numeroGiornata: 12, dataOra: RIGA.data_ora, avversaria: 'Sarnese' }],
    });
  });

  test('squadra senza partite → pronto con elenchi vuoti (la schermata dice che non ce ne sono)', async () => {
    squadraCuore.mockResolvedValue(12);
    datiDelDatabase([]);

    const esito = await ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE);

    expect(esito).toMatchObject({ stato: 'pronto', squadra: { nome: 'Sarnese' }, partiteMese: [], prossime: [] });
  });

  test('senza squadra del cuore → senza_squadra, nessuna lettura delle partite', async () => {
    squadraCuore.mockResolvedValue(undefined);

    await expect(ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE)).resolves.toEqual({
      stato: 'senza_squadra',
    });
    expect(from).not.toHaveBeenCalled();
  });

  test('lettura della squadra fallita → errore col messaggio del calendario', async () => {
    squadraCuore.mockRejectedValue(new Error('rete assente'));

    await expect(ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE)).resolves.toEqual({
      stato: 'errore',
      messaggio: MESSAGGI_CALENDARIO.nonDisponibile,
    });
  });

  test('lettura delle partite fallita → errore', async () => {
    squadraCuore.mockResolvedValue(11);
    from.mockImplementation(() => catena({ data: null, error: { message: 'KO' } }).proxy);

    await expect(ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE)).resolves.toEqual({
      stato: 'errore',
      messaggio: MESSAGGI_CALENDARIO.nonDisponibile,
    });
  });

  test('chiede al massimo le prossime partite stabilite', async () => {
    squadraCuore.mockResolvedValue(11);
    const catene: ReturnType<typeof catena>[] = [];
    from.mockImplementation(() => {
      const nuova = catena({ data: [], error: null });
      catene.push(nuova);
      return nuova.proxy;
    });

    await ConsultazioneCalendarioControl.caricaCalendario(NOVEMBRE);

    const limiti = catene.flatMap((c) => c.chiamate.filter(([metodo]) => metodo === 'limit'));
    expect(limiti).toEqual([['limit', [PROSSIME_PARTITE]]]);
  });

  test('cambio mese: solo le partite del mese; con errore → messaggio', async () => {
    datiDelDatabase([RIGA]);
    await expect(ConsultazioneCalendarioControl.caricaMese(11, NOVEMBRE)).resolves.toEqual({
      ok: true,
      partite: [{ id: 7, numeroGiornata: 12, dataOra: RIGA.data_ora, avversaria: 'Sarnese' }],
    });

    from.mockImplementation(() => catena({ data: null, error: { message: 'KO' } }).proxy);
    await expect(ConsultazioneCalendarioControl.caricaMese(11, NOVEMBRE)).resolves.toEqual({
      ok: false,
      errore: MESSAGGI_CALENDARIO.nonDisponibile,
    });
  });
});

describe('segnale di cambio squadra del cuore', () => {
  test('sale dopo un salvataggio riuscito', async () => {
    salva.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useVersioneSquadraCuore());
    const prima = result.current;

    await act(async () => {
      await GestioneSquadraControl.salvaSquadraCuore(12, ELENCO);
    });

    expect(result.current).toBe(prima + 1);
  });

  test('non sale se il salvataggio fallisce (5.a1) né se la scelta non è valida (4.a1)', async () => {
    const { result } = await renderHook(() => useVersioneSquadraCuore());
    const prima = result.current;

    salva.mockRejectedValue(new Error('rete assente'));
    await act(async () => {
      await GestioneSquadraControl.salvaSquadraCuore(12, ELENCO);
    });
    await act(async () => {
      await GestioneSquadraControl.salvaSquadraCuore(undefined, ELENCO);
    });

    expect(result.current).toBe(prima);
  });
});
