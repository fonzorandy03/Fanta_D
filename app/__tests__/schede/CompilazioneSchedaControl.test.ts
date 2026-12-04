import { CompilazioneSchedaControl } from '@/schede/control/CompilazioneSchedaControl';
import { leggiMieSchede, leggiScheda, salvaScheda, type Scheda } from '@/schede/dao/schedaDao';
import { MESSAGGI } from '@/schede/validazione/scheda';

jest.mock('@/schede/dao/schedaDao', () => ({
  leggiMieSchede: jest.fn(),
  leggiScheda: jest.fn(),
  salvaScheda: jest.fn(),
}));

const elenco = jest.mocked(leggiMieSchede);
const dettaglio = jest.mocked(leggiScheda);
const salva = jest.mocked(salvaScheda);

const rosa = (id: number, nome: string, calciatori: number[]) => ({
  id,
  nome,
  calciatori: calciatori.map((c) => ({
    id: c,
    nome: 'Nome',
    cognome: `Numero${c}`,
    ruolo: 'difensore' as const,
    schierato: false,
  })),
});

const SCHEDA: Scheda = {
  id: 'scheda-1',
  idLega: 'lega-1',
  numeroGiornata: 2,
  dataOra: '2026-12-11T14:00:00Z',
  inizioGiornata: '2026-12-11T14:00:00Z',
  chiusa: false,
  salvataAlmenoUnaVolta: false,
  golCasa: null,
  golOspite: null,
  bonusGol: 3,
  squadraCasa: rosa(1, 'Angri', [1, 2, 3, 4, 5]),
  squadraOspite: rosa(2, 'Solofra', [11, 12]),
};

const VALIDA = { golCasa: '2', golOspite: '1', calciatori: [1, 2, 3, 4, 11] };

beforeEach(() => jest.resetAllMocks());

it('distingue schede aperte e chiuse', async () => {
  dettaglio.mockResolvedValueOnce(SCHEDA).mockResolvedValueOnce({ ...SCHEDA, chiusa: true });

  await expect(CompilazioneSchedaControl.caricaScheda('scheda-1')).resolves.toMatchObject({
    stato: 'aperta',
  });
  await expect(CompilazioneSchedaControl.caricaScheda('scheda-1')).resolves.toMatchObject({
    stato: 'chiusa',
  });
});

it('spiega perché una lettura non riesce', async () => {
  elenco.mockRejectedValueOnce({ code: '42501' }).mockRejectedValueOnce(new Error('rete'));
  dettaglio.mockRejectedValue({ code: '42501' });

  await expect(CompilazioneSchedaControl.caricaElenco('lega-1')).resolves.toEqual({
    stato: 'vietata',
    messaggio: MESSAGGI.nonPartecipi,
  });
  await expect(CompilazioneSchedaControl.caricaElenco('lega-1')).resolves.toEqual({
    stato: 'non_disponibile',
    messaggio: MESSAGGI.schedeNonDisponibili,
  });
  await expect(CompilazioneSchedaControl.caricaScheda('scheda-1')).resolves.toEqual({
    stato: 'vietata',
    messaggio: MESSAGGI.nonTua,
  });
});

it('con dati errati segnala tutti i campi e non salva', async () => {
  dettaglio.mockResolvedValue(SCHEDA);

  await expect(
    CompilazioneSchedaControl.salva(SCHEDA, { golCasa: '', golOspite: '1', calciatori: [1] }),
  ).resolves.toEqual({
    esito: 'errore',
    risultato: MESSAGGI.risultatoNonValido,
    calciatori: MESSAGGI.numeroCalciatori,
  });
  expect(salva).not.toHaveBeenCalled();
});

it('a giornata iniziata chiude la scheda anche con dati errati (4.d)', async () => {
  dettaglio.mockResolvedValue({ ...SCHEDA, chiusa: true });

  await expect(
    CompilazioneSchedaControl.salva(SCHEDA, { golCasa: '', golOspite: '', calciatori: [] }),
  ).resolves.toEqual({ esito: 'chiusa', scheda: { ...SCHEDA, chiusa: true } });
  expect(salva).not.toHaveBeenCalled();
});

it('se non riesce a rileggere la scheda mostra gli errori dei dati', async () => {
  dettaglio.mockRejectedValue(new Error('rete'));

  await expect(
    CompilazioneSchedaControl.salva(SCHEDA, { ...VALIDA, golCasa: '30' }),
  ).resolves.toMatchObject({ esito: 'errore', risultato: MESSAGGI.risultatoNonValido });
});

it('salva e restituisce la scheda aggiornata', async () => {
  salva.mockResolvedValue({ esito: 'salvata' });

  const risultato = await CompilazioneSchedaControl.salva(SCHEDA, VALIDA);

  expect(salva).toHaveBeenCalledWith('scheda-1', 2, 1, [1, 2, 3, 4, 11]);
  expect(risultato).toMatchObject({
    esito: 'salvata',
    scheda: { golCasa: 2, golOspite: 1, salvataAlmenoUnaVolta: true },
  });
  if (risultato.esito !== 'salvata') throw new Error('esito inatteso');
  expect(risultato.scheda.squadraOspite.calciatori.map((c) => c.schierato)).toEqual([true, false]);
});

it('a giornata iniziata restituisce la scheda senza le modifiche (4.d)', async () => {
  salva.mockResolvedValue({ esito: 'chiusa', salvataAlmenoUnaVolta: false });

  await expect(CompilazioneSchedaControl.salva(SCHEDA, VALIDA)).resolves.toEqual({
    esito: 'chiusa',
    scheda: { ...SCHEDA, chiusa: true },
  });
});

it('riporta gli errori del server (5.a)', async () => {
  salva.mockRejectedValue(new Error('Network request failed'));

  await expect(CompilazioneSchedaControl.salva(SCHEDA, VALIDA)).resolves.toEqual({
    esito: 'errore',
    generale: MESSAGGI.salvataggioNonRiuscito,
  });
});
