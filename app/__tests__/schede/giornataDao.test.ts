import { supabase } from '@/lib/supabase';
import { leggiGiornataCorrente, salvaPartiteGiornata } from '@/schede/dao/giornataDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

it('legge la giornata corrente con la funzione del database', async () => {
  rpc.mockResolvedValue({
    data: {
      girone: 'Girone H',
      numero_giornata: 2,
      partite: [
        { id: 4, squadra_casa: 'A', squadra_ospite: 'B', data_ora: '2026-12-11T14:00:00Z', selezionata: true },
      ],
    },
    error: null,
  });

  await expect(leggiGiornataCorrente('lega-1')).resolves.toEqual({
    girone: 'Girone H',
    numeroGiornata: 2,
    partite: [
      { id: 4, squadraCasa: 'A', squadraOspite: 'B', dataOra: '2026-12-11T14:00:00Z', selezionata: true },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('partite_giornata_corrente', { p_lega_id: 'lega-1' });
});

it('salva la scelta con la funzione del database', async () => {
  rpc.mockResolvedValue({ error: null });

  await salvaPartiteGiornata('lega-1', 2, [4, 5]);

  expect(rpc).toHaveBeenCalledWith('salva_partite_giornata', {
    p_lega_id: 'lega-1',
    p_numero_giornata: 2,
    p_partite: [4, 5],
  });
});

it('rilancia gli errori del database', async () => {
  const error = { code: 'P0001', message: 'errore' };
  rpc.mockResolvedValue({ data: null, error });

  await expect(leggiGiornataCorrente('lega-1')).rejects.toBe(error);
  await expect(salvaPartiteGiornata('lega-1', 2, [4])).rejects.toBe(error);
});
