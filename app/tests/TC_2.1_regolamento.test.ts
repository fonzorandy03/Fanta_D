// Regolamento della lega (UC-FD-01, card US_FD_11): casi TC_2.1_3–8 del Test
// Case Specification sulla validazione, sul Control e sul DAO. I pulsanti − e +
// del modulo non permettono di inserire quei valori: si verificano qui, e nel
// database in supabase/tests/database/15_creazione_lega.test.sql.
import { CreazioneLegaControl } from '@/leghe/control/CreazioneLegaControl';
import { creaLega } from '@/leghe/dao/legaDao';
import {
  formattaValore,
  REGOLAMENTO_PREDEFINITO,
  spostaValore,
  validaRegolamento,
} from '@/leghe/validazione/regolamento';

const mockRpc = jest.fn();

jest.mock('@/leghe/dao/legaDao', () => ({ creaLega: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: mockRpc } }));

const dao = jest.mocked(creaLega);
const daoVero = jest.requireActual<typeof import('@/leghe/dao/legaDao')>('@/leghe/dao/legaDao');
const NOME = 'Lega dell’Irpinia';
const GIRONE = 7;

beforeEach(() => jest.resetAllMocks());

const MESSAGGIO_GOL = 'Il bonus gol deve essere compreso tra 0,5 e 6 ed essere multiplo di 0,5';
const MESSAGGIO_MALUS =
  'Il malus ammonizione deve essere compreso tra −5 e 0 ed essere multiplo di 0,5';
const MESSAGGIO_PRONOSTICO =
  'I punti del pronostico esatto devono essere compresi tra 0,5 e 10 ed essere multipli di 0,5';

const FUORI_REGOLA = [
  ['TC_2.1_3 bonus gol 7', 'bonusGol', 7, MESSAGGIO_GOL],
  ['TC_2.1_4 bonus gol 2,3', 'bonusGol', 2.3, MESSAGGIO_GOL],
  ['TC_2.1_5 malus −6', 'malusAmmonizione', -6, MESSAGGIO_MALUS],
  ['TC_2.1_6 malus −1,2', 'malusAmmonizione', -1.2, MESSAGGIO_MALUS],
  ['TC_2.1_7 pronostico 12', 'bonusPronosticoEsatto', 12, MESSAGGIO_PRONOSTICO],
  ['TC_2.1_8 pronostico 4,3', 'bonusPronosticoEsatto', 4.3, MESSAGGIO_PRONOSTICO],
] as const;

test.each(FUORI_REGOLA)('%s → errore solo su quella voce', (_caso, voce, valore, messaggio) => {
  expect(validaRegolamento({ ...REGOLAMENTO_PREDEFINITO, [voce]: valore })).toEqual({
    [voce]: messaggio,
  });
});

test.each([
  ['predefinito', REGOLAMENTO_PREDEFINITO],
  ['minimi', { bonusGol: 0.5, malusAmmonizione: -5, bonusPronosticoEsatto: 0.5 }],
  ['massimi', { bonusGol: 6, malusAmmonizione: 0, bonusPronosticoEsatto: 10 }],
])('regolamento %s → nessun errore', (_caso, regolamento) => {
  expect(validaRegolamento(regolamento)).toEqual({});
});

test.each([
  ['bonusGol', 0],
  ['bonusGol', 6.5],
  ['malusAmmonizione', 0.5],
  ['malusAmmonizione', -5.5],
  ['bonusPronosticoEsatto', 0],
  ['bonusPronosticoEsatto', 10.5],
  ['bonusGol', Number.NaN],
] as const)('%s = %p, appena fuori dai limiti → errore', (voce, valore) => {
  expect(validaRegolamento({ ...REGOLAMENTO_PREDEFINITO, [voce]: valore })).toHaveProperty(voce);
});

test('più voci sbagliate → un errore per ciascuna', () => {
  expect(
    validaRegolamento({ bonusGol: 7, malusAmmonizione: -6, bonusPronosticoEsatto: 12 }),
  ).toEqual({
    bonusGol: MESSAGGIO_GOL,
    malusAmmonizione: MESSAGGIO_MALUS,
    bonusPronosticoEsatto: MESSAGGIO_PRONOSTICO,
  });
});

test('i pulsanti avanzano di 0,5 e si fermano ai limiti', () => {
  expect(spostaValore('bonusGol', 3, 1)).toBe(3.5);
  expect(spostaValore('bonusGol', 6, 1)).toBe(6);
  expect(spostaValore('malusAmmonizione', -0.5, 1)).toBe(0);
  expect(spostaValore('malusAmmonizione', -5, -1)).toBe(-5);
  expect(spostaValore('bonusPronosticoEsatto', 0.5, -1)).toBe(0.5);
});

test('i valori si mostrano come nel mockup', () => {
  expect([3, -0.5, 5, 0, 3.5].map(formattaValore)).toEqual(['+3', '−0,5', '+5', '0', '+3,5']);
});

test.each(FUORI_REGOLA)(
  '%s → il Control segnala la voce e non chiama il DAO',
  async (_caso, voce, valore, messaggio) => {
    const esito = await CreazioneLegaControl.creaLega(NOME, GIRONE, {
      ...REGOLAMENTO_PREDEFINITO,
      [voce]: valore,
    });

    expect(esito).toEqual({ ok: false, [voce]: messaggio });
    expect(dao).not.toHaveBeenCalled();
  },
);

test('regolamento valido → il Control lo passa al DAO', async () => {
  dao.mockResolvedValueOnce('lega-1');
  const regolamento = { bonusGol: 4.5, malusAmmonizione: -1, bonusPronosticoEsatto: 7.5 };

  const esito = await CreazioneLegaControl.creaLega(NOME, GIRONE, regolamento);

  expect(esito).toEqual({ ok: true, id: 'lega-1' });
  expect(dao).toHaveBeenCalledWith(NOME, GIRONE, regolamento);
});

test('DAO con regolamento → crea_lega riceve i tre valori', async () => {
  mockRpc.mockResolvedValue({ data: 'lega-1', error: null });

  await daoVero.creaLega(NOME, GIRONE, {
    bonusGol: 4.5,
    malusAmmonizione: -1,
    bonusPronosticoEsatto: 7.5,
  });

  expect(mockRpc).toHaveBeenCalledWith('crea_lega', {
    p_nome: NOME,
    p_girone_id: GIRONE,
    p_bonus_gol: 4.5,
    p_malus_ammonizione: -1,
    p_bonus_pronostico_esatto: 7.5,
  });
});

test('DAO senza regolamento → crea_lega riceve solo nome e girone', async () => {
  mockRpc.mockResolvedValue({ data: 'lega-1', error: null });

  await daoVero.creaLega(NOME, GIRONE);

  expect(mockRpc.mock.calls[0][1]).toStrictEqual({ p_nome: NOME, p_girone_id: GIRONE });
});
