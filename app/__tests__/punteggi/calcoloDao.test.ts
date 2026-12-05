import { supabase } from '@/lib/supabase';
import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  pubblicaPunteggiGiornata,
} from '@/punteggi/dao/calcoloDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

it('legge le giornate da calcolare con la funzione del database', async () => {
  rpc.mockResolvedValue({
    data: {
      lega: 'Lega Demo',
      giornate: [
        {
          id: 'giornata-1',
          numero: 1,
          calcolata: true,
          statistiche_disponibili: false,
          partite_senza_statistiche: ['A – B'],
        },
      ],
    },
    error: null,
  });

  await expect(leggiGiornateDaCalcolare('lega-1')).resolves.toEqual({
    lega: 'Lega Demo',
    giornate: [
      {
        id: 'giornata-1',
        numero: 1,
        calcolata: true,
        statisticheDisponibili: false,
        partiteSenzaStatistiche: ['A – B'],
      },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('giornate_da_calcolare', { p_lega_id: 'lega-1' });
});

it('calcola con la funzione del database e legge il riepilogo', async () => {
  const scheda = {
    partecipante: 'presidente_demo',
    nome_squadra: null,
    squadra_casa: 'A',
    squadra_ospite: 'B',
    gol_casa: 2,
    gol_ospite: 1,
  };
  rpc.mockResolvedValue({
    data: {
      giornata_id: 'giornata-1',
      numero: 1,
      schede: [
        { ...scheda, id: 's1', gol_casa_pronostico: 2, gol_ospite_pronostico: 1, punti_pronostico: 5, punti_calciatori: 2.5, totale: 7.5 },
        { ...scheda, id: 's2', gol_casa_pronostico: null, gol_ospite_pronostico: null, punti_pronostico: 0, punti_calciatori: 0, totale: 0 },
      ],
    },
    error: null,
  });

  const riepilogo = await calcolaPunteggiGiornata('giornata-1');

  expect(rpc).toHaveBeenCalledWith('calcola_giornata', { p_giornata_id: 'giornata-1' });
  expect(riepilogo).toMatchObject({ idGiornata: 'giornata-1', numero: 1 });
  expect(riepilogo.schede[0]).toEqual({
    id: 's1',
    partecipante: 'presidente_demo',
    nomeSquadra: null,
    squadraCasa: 'A',
    squadraOspite: 'B',
    golCasa: 2,
    golOspite: 1,
    pronostico: { golCasa: 2, golOspite: 1 },
    puntiPronostico: 5,
    puntiCalciatori: 2.5,
    totale: 7.5,
  });
  expect(riepilogo.schede[1].pronostico).toBeNull();
});

it('pubblica con la funzione del database e legge la classifica aggiornata', async () => {
  rpc.mockResolvedValue({
    data: {
      giornata_id: 'giornata-1',
      numero: 1,
      data_aggiornamento: '2026-12-05T10:00:00+00:00',
      classifica: [
        { posizione: 1, partecipante: 'presidente_demo', nome_squadra: 'Lupi', punti_totali: 7.5, punti_giornata: 7.5 },
        { posizione: 2, partecipante: 'allenatore_demo', nome_squadra: null, punti_totali: 2.5, punti_giornata: 2.5 },
      ],
    },
    error: null,
  });

  await expect(pubblicaPunteggiGiornata('giornata-1')).resolves.toEqual({
    idGiornata: 'giornata-1',
    numero: 1,
    dataAggiornamento: '2026-12-05T10:00:00+00:00',
    classifica: [
      { posizione: 1, partecipante: 'presidente_demo', nomeSquadra: 'Lupi', puntiTotali: 7.5, puntiGiornata: 7.5 },
      { posizione: 2, partecipante: 'allenatore_demo', nomeSquadra: null, puntiTotali: 2.5, puntiGiornata: 2.5 },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('pubblica_giornata', { p_giornata_id: 'giornata-1' });
});

it('passa avanti gli errori del database', async () => {
  rpc.mockResolvedValue({ data: null, error: { code: '42501' } });

  await expect(leggiGiornateDaCalcolare('lega-1')).rejects.toEqual({ code: '42501' });
  await expect(calcolaPunteggiGiornata('giornata-1')).rejects.toEqual({ code: '42501' });
  await expect(pubblicaPunteggiGiornata('giornata-1')).rejects.toEqual({ code: '42501' });
});
