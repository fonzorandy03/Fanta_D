import { supabase } from '@/lib/supabase';
import { leggiDettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc) as unknown as jest.Mock;

beforeEach(() => rpc.mockReset());

const RISPOSTA = {
  scheda_id: 'scheda-1',
  lega: 'Lega Irpinia',
  numero_giornata: 10,
  squadra_casa: 'Roccalbese',
  squadra_ospite: 'Fontebella',
  gol_casa: 2,
  gol_ospite: 1,
  compilata: true,
  gol_casa_pronostico: 2,
  gol_ospite_pronostico: 1,
  punti_pronostico: 5,
  calciatori: [
    { id: 1, nome: 'Marco', cognome: 'Vitale', squadra: 'Roccalbese', casa: true, gol: 1, ammonizioni: 0, punti: 3 },
  ],
  totale: 8,
  regolamento: { bonus_gol: 3, malus_ammonizione: -0.5, bonus_pronostico_esatto: 5 },
};

it('legge il dettaglio con la funzione del database, senza Edge Function', async () => {
  rpc.mockResolvedValue({ data: RISPOSTA, error: null });

  await expect(leggiDettaglioPunteggio('scheda-1')).resolves.toEqual({
    idScheda: 'scheda-1',
    lega: 'Lega Irpinia',
    numeroGiornata: 10,
    squadraCasa: 'Roccalbese',
    squadraOspite: 'Fontebella',
    golCasa: 2,
    golOspite: 1,
    compilata: true,
    pronostico: { golCasa: 2, golOspite: 1 },
    puntiPronostico: 5,
    calciatori: RISPOSTA.calciatori,
    totale: 8,
    regolamento: { bonusGol: 3, malusAmmonizione: -0.5, bonusPronosticoEsatto: 5 },
  });
  expect(rpc).toHaveBeenCalledWith('dettaglio_punteggio_scheda', { p_scheda_id: 'scheda-1' });
});

it('senza pronostico restituisce pronostico null', async () => {
  rpc.mockResolvedValue({
    data: { ...RISPOSTA, compilata: false, gol_casa_pronostico: null, gol_ospite_pronostico: null, calciatori: [] },
    error: null,
  });

  const dettaglio = await leggiDettaglioPunteggio('scheda-1');

  expect(dettaglio.pronostico).toBeNull();
  expect(dettaglio.calciatori).toEqual([]);
});

it('lascia passare l’errore del server', async () => {
  const errore = { code: '42501', message: 'Solo i partecipanti' };
  rpc.mockResolvedValue({ data: null, error: errore });

  await expect(leggiDettaglioPunteggio('scheda-1')).rejects.toBe(errore);
});
