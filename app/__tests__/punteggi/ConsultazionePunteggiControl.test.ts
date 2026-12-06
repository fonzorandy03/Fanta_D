import { ConsultazionePunteggiControl } from '@/punteggi/control/ConsultazionePunteggiControl';
import { leggiDettaglioPunteggio, type DettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';
import { MESSAGGI_DETTAGLIO } from '@/punteggi/validazione/dettaglioPunteggio';

jest.mock('@/punteggi/dao/dettaglioPunteggioDao', () => ({ leggiDettaglioPunteggio: jest.fn() }));

const leggi = jest.mocked(leggiDettaglioPunteggio);

beforeEach(() => jest.resetAllMocks());

it('restituisce il dettaglio della scheda', async () => {
  const dettaglio = {
    idScheda: 'scheda-1',
    lega: 'Lega Irpinia',
    numeroGiornata: 10,
    totale: 10.5,
  } as DettaglioPunteggio;
  leggi.mockResolvedValue(dettaglio);

  await expect(ConsultazionePunteggiControl.consultaDettaglio('scheda-1')).resolves.toEqual({
    stato: 'pronto',
    ...dettaglio,
  });
  expect(leggi).toHaveBeenCalledWith('scheda-1');
});

it('a chi non partecipa alla lega dice che il dettaglio è riservato', async () => {
  leggi.mockRejectedValue({ code: '42501', message: 'permission denied' });

  await expect(ConsultazionePunteggiControl.consultaDettaglio('scheda-1')).resolves.toEqual({
    stato: 'vietata',
    messaggio: MESSAGGI_DETTAGLIO.soloPartecipanti,
  });
});

it('prima della pubblicazione dice che i punteggi non ci sono ancora', async () => {
  leggi.mockRejectedValue({ message: MESSAGGI_DETTAGLIO.nonPubblicati });

  await expect(ConsultazionePunteggiControl.consultaDettaglio('scheda-1')).resolves.toEqual({
    stato: 'non_pubblicato',
    messaggio: MESSAGGI_DETTAGLIO.nonPubblicati,
  });
});

it('con un errore imprevisto invita a riprovare', async () => {
  leggi.mockRejectedValue(new Error('rete'));

  await expect(ConsultazionePunteggiControl.consultaDettaglio('scheda-1')).resolves.toEqual({
    stato: 'non_disponibile',
    messaggio: MESSAGGI_DETTAGLIO.nonDisponibile,
  });
});
