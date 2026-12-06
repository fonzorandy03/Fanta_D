import { CreazioneLegaControl } from '@/leghe/control/CreazioneLegaControl';
import { creaLega } from '@/leghe/dao/legaDao';

jest.mock('@/leghe/dao/legaDao', () => ({ creaLega: jest.fn() }));

const dao = jest.mocked(creaLega);
const idLega = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';
const girone = 1;
const MESSAGGIO_NOME =
  'Il nome della lega deve contenere da 3 a 30 caratteri tra lettere, numeri, spazi, apostrofo o trattino';

beforeEach(() => jest.resetAllMocks());

test.each([
  ['TC_2.1_1 nome troppo corto', 'FC'],
  ['TC_2.1_2 nome con caratteri non ammessi', 'Lega #1 @Solofra'],
])('%s → errore sul nome, DAO non chiamato', async (_caso, nome) => {
  const esito = await CreazioneLegaControl.creaLega(nome, girone);

  expect(esito).toEqual({ ok: false, nome: MESSAGGIO_NOME, girone: undefined });
  expect(dao).not.toHaveBeenCalled();
});

test('TC_2.1_9 girone non selezionato → errore sul girone, DAO non chiamato', async () => {
  const esito = await CreazioneLegaControl.creaLega('Lega dell’Irpinia');

  expect(esito).toEqual({
    ok: false,
    nome: undefined,
    girone: 'Seleziona il girone di Serie D di riferimento',
  });
  expect(dao).not.toHaveBeenCalled();
});

test('TC_2.1_10 nome e girone validi → DAO chiamato una volta, restituisce l’id', async () => {
  dao.mockResolvedValueOnce(idLega);

  const esito = await CreazioneLegaControl.creaLega('Lega dell’Irpinia', girone);

  expect(esito).toEqual({ ok: true, id: idLega });
  expect(dao).toHaveBeenCalledTimes(1);
  expect(dao).toHaveBeenCalledWith('Lega dell’Irpinia', girone);
});
