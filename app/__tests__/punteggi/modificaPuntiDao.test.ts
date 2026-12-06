import { supabase } from '@/lib/supabase';
import { modificaPunti } from '@/punteggi/dao/modificaPuntiDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

it('salva i punti con la funzione del database e legge la classifica aggiornata', async () => {
  rpc.mockResolvedValue({
    data: {
      lega: 'Lega dell’Irpinia',
      ultima_giornata: 12,
      data_aggiornamento: '2026-12-06T15:00:00+00:00',
      presidente: true,
      classifica: [
        { posizione: 1, utente_id: 'u-luca', partecipante: 'luca_bianchi', nome_squadra: null, punti_totali: 170.5, sono_io: false },
        { posizione: 2, utente_id: 'u-anna', partecipante: 'anna.verdi', nome_squadra: null, punti_totali: 161, sono_io: false },
      ],
    },
    error: null,
  });

  await expect(modificaPunti('lega-1', 'u-luca', 170.5)).resolves.toEqual({
    lega: 'Lega dell’Irpinia',
    ultimaGiornata: 12,
    dataAggiornamento: '2026-12-06T15:00:00+00:00',
    presidente: true,
    righe: [
      { posizione: 1, utenteId: 'u-luca', partecipante: 'luca_bianchi', nomeSquadra: null, puntiTotali: 170.5, sonoIo: false },
      { posizione: 2, utenteId: 'u-anna', partecipante: 'anna.verdi', nomeSquadra: null, puntiTotali: 161, sonoIo: false },
    ],
  });
  expect(rpc).toHaveBeenCalledWith('modifica_punti', {
    p_lega_id: 'lega-1',
    p_utente_id: 'u-luca',
    p_punteggio: 170.5,
  });
});

it('passa avanti gli errori del database', async () => {
  rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'no' } });

  await expect(modificaPunti('lega-1', 'u-luca', 170.5)).rejects.toEqual({ code: '42501', message: 'no' });
});
