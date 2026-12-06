// DAO dell'aggiornamento del listone (US_FD_28).
// Questi test NON derivano dalla TCS, che non ha test case per FD-RF-28: sono
// ricavati dal requisito FD-RF-28 e dalla descrizione dell'Amministratore di
// Sistema nel RAD.
import { aggiornaListone } from '@/dati-sportivi/dao/listoneDao';
import type { RigaListone } from '@/dati-sportivi/validazione/listone';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

const RIGHE: RigaListone[] = [
  { riga: 1, nome: 'Mario', cognome: 'Rossi', ruolo: 'attaccante', squadra: 'Virtus Valle' },
];

beforeEach(() => rpc.mockReset());

it('manda le righe alla funzione aggiorna_listone e legge il riepilogo', async () => {
  rpc.mockResolvedValue({ data: { aggiunti: 1, aggiornati: 0, invariati: 0 }, error: null });

  await expect(aggiornaListone(RIGHE)).resolves.toEqual({ aggiunti: 1, aggiornati: 0, invariati: 0 });
  expect(rpc).toHaveBeenCalledWith('aggiorna_listone', { p_calciatori: RIGHE });
});

it('rilancia l’errore del database', async () => {
  const errore = { code: '42501', message: 'Solo l’Amministratore di Sistema può aggiornare il listone' };
  rpc.mockResolvedValue({ data: null, error: errore });

  await expect(aggiornaListone(RIGHE)).rejects.toBe(errore);
});
