import { supabase } from '@/lib/supabase';
import { leggiMieSchede, leggiScheda, salvaScheda } from '@/schede/dao/schedaDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

it('legge le schede dell’utente con la funzione del database', async () => {
  rpc.mockResolvedValue({
    data: {
      lega: 'Lega Demo',
      giornate: [
        {
          numero: 2,
          inizio: '2026-12-11T14:00:00Z',
          schede: [
            {
              id: 'scheda-1',
              squadra_casa: 'A',
              squadra_ospite: 'B',
              data_ora: '2026-12-11T14:00:00Z',
              stato: 'salvata',
              gol_casa: 2,
              gol_ospite: 1,
            },
          ],
        },
      ],
    },
    error: null,
  });

  await expect(leggiMieSchede('lega-1')).resolves.toEqual({
    lega: 'Lega Demo',
    giornate: [
      {
        numero: 2,
        inizio: '2026-12-11T14:00:00Z',
        pubblicata: false,
        schede: [
          {
            id: 'scheda-1',
            squadraCasa: 'A',
            squadraOspite: 'B',
            dataOra: '2026-12-11T14:00:00Z',
            stato: 'salvata',
            golCasa: 2,
            golOspite: 1,
          },
        ],
      },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('mie_schede', { p_lega_id: 'lega-1' });
});

it('per le giornate pubblicate riporta il punteggio di ogni scheda', async () => {
  rpc.mockResolvedValue({
    data: {
      lega: 'Lega Demo',
      giornate: [
        {
          numero: 1,
          inizio: '2026-12-04T14:00:00Z',
          pubblicata: true,
          schede: [
            {
              id: 'scheda-2',
              squadra_casa: 'A',
              squadra_ospite: 'B',
              data_ora: '2026-12-04T14:00:00Z',
              stato: 'chiusa',
              gol_casa: null,
              gol_ospite: null,
              punteggio: 10.5,
            },
          ],
        },
      ],
    },
    error: null,
  });

  const { giornate } = await leggiMieSchede('lega-1');

  expect(giornate[0].pubblicata).toBe(true);
  expect(giornate[0].schede[0].punteggio).toBe(10.5);
});

it('legge il dettaglio di una scheda', async () => {
  const rosa = { id: 1, nome: 'A', calciatori: [] };
  rpc.mockResolvedValue({
    data: {
      id: 'scheda-1',
      lega_id: 'lega-1',
      numero_giornata: 2,
      data_ora: '2026-12-11T14:00:00Z',
      inizio_giornata: '2026-12-11T13:00:00Z',
      chiusa: false,
      salvata_almeno_una_volta: true,
      gol_casa: 2,
      gol_ospite: 0,
      bonus_gol: 3,
      squadra_casa: rosa,
      squadra_ospite: { ...rosa, id: 2, nome: 'B' },
    },
    error: null,
  });

  await expect(leggiScheda('scheda-1')).resolves.toMatchObject({
    idLega: 'lega-1',
    numeroGiornata: 2,
    inizioGiornata: '2026-12-11T13:00:00Z',
    salvataAlmenoUnaVolta: true,
    golOspite: 0,
    bonusGol: 3,
    squadraOspite: { nome: 'B' },
  });
  expect(rpc).toHaveBeenCalledWith('dettaglio_scheda', { p_scheda_id: 'scheda-1' });
});

it('salva la scheda con la funzione del database', async () => {
  rpc.mockResolvedValue({ data: { esito: 'salvata' }, error: null });

  await expect(salvaScheda('scheda-1', 2, 1, [1, 2, 3, 4, 5])).resolves.toEqual({
    esito: 'salvata',
  });
  expect(rpc).toHaveBeenCalledWith('salva_scheda', {
    p_scheda_id: 'scheda-1',
    p_gol_casa: 2,
    p_gol_ospite: 1,
    p_calciatori: [1, 2, 3, 4, 5],
  });
});

it('riporta l’esito di scheda chiusa (4.d)', async () => {
  rpc.mockResolvedValue({
    data: { esito: 'chiusa', salvata_almeno_una_volta: false },
    error: null,
  });

  await expect(salvaScheda('scheda-1', 2, 1, [1, 2, 3, 4, 5])).resolves.toEqual({
    esito: 'chiusa',
    salvataAlmenoUnaVolta: false,
  });
});

it('rilancia gli errori del server', async () => {
  const errore = { code: 'P0001', message: 'Devi schierare esattamente 5 calciatori' };
  rpc.mockResolvedValue({ data: null, error: errore });

  await expect(leggiMieSchede('lega-1')).rejects.toBe(errore);
  await expect(leggiScheda('scheda-1')).rejects.toBe(errore);
  await expect(salvaScheda('scheda-1', 1, 1, [])).rejects.toBe(errore);
});
