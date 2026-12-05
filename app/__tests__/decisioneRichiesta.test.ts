import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import { decidiRichiestaLega, leggiRichiesteLega } from '@/leghe/dao/invitoDao';

jest.mock('@/leghe/dao/invitoDao', () => ({
  decidiRichiestaLega: jest.fn(),
  leggiRichiesteLega: jest.fn(),
}));

const idLega = 'b355e2cd-6f43-42ba-b0e6-bb8053ed2ef3';
const richiesta = { id: 'a355e2cd-6f43-42ba-b0e6-bb8053ed2ef3', nomeUtente: 'luca_bianchi' };
const decidi = jest.mocked(decidiRichiestaLega);
const leggi = jest.mocked(leggiRichiesteLega);

beforeEach(() => jest.resetAllMocks());

test('TC_2.2_8 il Presidente rifiuta → la richiesta esce dalle richieste in sospeso', async () => {
  leggi.mockResolvedValueOnce([richiesta]).mockResolvedValueOnce([]);
  decidi.mockResolvedValueOnce(undefined);

  await expect(GestioneInvitoControl.elencoRichieste(idLega))
    .resolves.toEqual({ ok: true, dati: [richiesta] });
  await expect(GestioneInvitoControl.rifiutaRichiesta(richiesta.id))
    .resolves.toEqual({ ok: true, dati: undefined });
  expect(decidi).toHaveBeenCalledWith(richiesta.id, false);
  await expect(GestioneInvitoControl.elencoRichieste(idLega))
    .resolves.toEqual({ ok: true, dati: [] });
});

test('TC_2.2_9 il Presidente accetta → il DAO conferma l’adesione', async () => {
  decidi.mockResolvedValueOnce(undefined);

  await expect(GestioneInvitoControl.accettaRichiesta(richiesta.id))
    .resolves.toEqual({ ok: true, dati: undefined });
  expect(decidi).toHaveBeenCalledTimes(1);
  expect(decidi).toHaveBeenCalledWith(richiesta.id, true);
});

test('un non Presidente riceve un errore e nessuna richiesta', async () => {
  leggi.mockRejectedValueOnce(new Error('presidente_richiesto'));
  await expect(GestioneInvitoControl.elencoRichieste(idLega))
    .resolves.toEqual({ ok: false, errore: 'Solo il Presidente della lega può gestire le richieste.' });
});

test('una decisione già registrata viene segnalata', async () => {
  decidi.mockRejectedValueOnce(new Error('richiesta_non_disponibile'));
  await expect(GestioneInvitoControl.accettaRichiesta(richiesta.id))
    .resolves.toEqual({ ok: false, errore: 'La richiesta non è più in attesa di approvazione.' });
});
