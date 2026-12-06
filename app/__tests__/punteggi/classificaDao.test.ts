import { supabase } from '@/lib/supabase';
import { leggiClassifica } from '@/punteggi/dao/classificaDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

it('legge la classifica con la funzione del database', async () => {
  rpc.mockResolvedValue({
    data: {
      lega: 'Lega Irpinia',
      ultima_giornata: 12,
      data_aggiornamento: '2026-11-30T17:00:00+00:00',
      presidente: false,
      classifica: [
        { posizione: 1, utente_id: 'u-luca', partecipante: 'luca_bianchi', nome_squadra: null, punti_totali: 168.5, sono_io: true },
        { posizione: 2, utente_id: 'u-anna', partecipante: 'anna.verdi', nome_squadra: 'Volpi', punti_totali: 161, sono_io: false },
      ],
    },
    error: null,
  });

  await expect(leggiClassifica('lega-1')).resolves.toEqual({
    lega: 'Lega Irpinia',
    ultimaGiornata: 12,
    dataAggiornamento: '2026-11-30T17:00:00+00:00',
    presidente: false,
    righe: [
      { posizione: 1, utenteId: 'u-luca', partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 168.5, sonoIo: true },
      { posizione: 2, utenteId: 'u-anna', partecipante: 'anna.verdi', nomeSquadra: 'Volpi', puntiTotali: 161, sonoIo: false },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('classifica_lega', { p_lega_id: 'lega-1' });
});

it('senza giornate pubblicate l’ultima giornata è null', async () => {
  rpc.mockResolvedValue({
    data: { lega: 'Lega Demo', ultima_giornata: null, data_aggiornamento: null, presidente: true, classifica: [] },
    error: null,
  });

  await expect(leggiClassifica('lega-1')).resolves.toMatchObject({
    ultimaGiornata: null,
    dataAggiornamento: null,
    righe: [],
  });
});

it('passa avanti gli errori del database', async () => {
  rpc.mockResolvedValue({ data: null, error: { code: '42501' } });

  await expect(leggiClassifica('lega-1')).rejects.toEqual({ code: '42501' });
});
