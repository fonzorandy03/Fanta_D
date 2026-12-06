// US_FD_25: visualizzazione delle mie leghe in ConsultazioneLegaControl (FD-RF-25).
// Si simula solo legaDao. Risultati attesi da TCS §1.2.4 e TP §11.2.4.
import { ConsultazioneLegaControl } from '@/leghe/control/ConsultazioneLegaControl';
import { leggiMieLeghe, type LegaPartecipata } from '@/leghe/dao/legaDao';

jest.mock('@/leghe/dao/legaDao', () => ({ leggiMieLeghe: jest.fn() }));

const dao = jest.mocked(leggiMieLeghe);

const IRPINIA: LegaPartecipata = {
  id: 'b2400000-0000-4000-8000-000000000001',
  nome: 'Lega dell’Irpinia',
  girone: 'Girone G',
  partecipanti: 2,
  presidente: false,
};
const AMICI: LegaPartecipata = {
  id: 'b2400000-0000-4000-8000-000000000002',
  nome: 'Lega degli amici',
  girone: 'Girone G',
  partecipanti: 2,
  presidente: false,
};

beforeEach(() => jest.resetAllMocks());

test('TC_2.4_1 luca_bianchi partecipa a due leghe → esattamente "Lega dell’Irpinia" e "Lega degli amici"', async () => {
  dao.mockResolvedValueOnce([AMICI, IRPINIA]);

  const esito = await ConsultazioneLegaControl.consultaMieLeghe();

  expect(esito).toEqual({ ok: true, dati: [AMICI, IRPINIA] });
  expect(dao).toHaveBeenCalledTimes(1);
});

test('TC_2.4_2 sara.conti non partecipa ad alcuna lega → elenco vuoto, nessun errore', async () => {
  dao.mockResolvedValueOnce([]);

  expect(await ConsultazioneLegaControl.consultaMieLeghe()).toEqual({ ok: true, dati: [] });
});

test('Extra: senza sessione il DAO restituisce null e il Control lo riporta', async () => {
  dao.mockResolvedValueOnce(null);

  expect(await ConsultazioneLegaControl.consultaMieLeghe()).toEqual({ ok: true, dati: null });
});

test('Extra: errore del DAO → messaggio di errore', async () => {
  dao.mockRejectedValueOnce(new Error('rete assente'));

  expect(await ConsultazioneLegaControl.consultaMieLeghe()).toEqual({
    ok: false,
    errore: 'Impossibile caricare le leghe.',
  });
});
