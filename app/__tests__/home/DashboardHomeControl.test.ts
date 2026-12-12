import { DashboardHomeControl } from '@/leghe/control/DashboardHomeControl';
import { MESSAGGI_HOME } from '@/leghe/validazione/dashboardHome';
import { leggiClassifica } from '@/punteggi/dao/classificaDao';
import { leggiDettaglioPunteggio, type DettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';
import { leggiMieSchede } from '@/schede/dao/schedaDao';

jest.mock('@/punteggi/dao/classificaDao', () => ({ leggiClassifica: jest.fn() }));
jest.mock('@/punteggi/dao/dettaglioPunteggioDao', () => ({ leggiDettaglioPunteggio: jest.fn() }));
jest.mock('@/schede/dao/schedaDao', () => ({ leggiMieSchede: jest.fn() }));

beforeEach(() => jest.resetAllMocks());

describe('caricaPosizione', () => {
  it('dà la posizione dell’utente', async () => {
    jest.mocked(leggiClassifica).mockResolvedValue({
      lega: 'Lega Demo',
      ultimaGiornata: 10,
      dataAggiornamento: null,
      presidente: false,
      righe: [{ posizione: 1, partecipante: 'io', nomeSquadra: null, puntiTotali: 52, sonoIo: true, utenteId: 'u' }],
    });

    await expect(DashboardHomeControl.caricaPosizione('lega-1')).resolves.toEqual({ stato: 'pronta', dati: 1 });
    expect(leggiClassifica).toHaveBeenCalledWith('lega-1');
  });

  it('un errore diventa un messaggio', async () => {
    jest.mocked(leggiClassifica).mockRejectedValue({ code: '42501' });

    await expect(DashboardHomeControl.caricaPosizione('lega-1')).resolves.toEqual({
      stato: 'errore',
      messaggio: MESSAGGI_HOME.posizione,
    });
  });
});

describe('caricaGiornate', () => {
  const schede = {
    lega: 'Lega Demo',
    giornate: [
      { numero: 11, pubblicata: false, inizio: '', schede: [] },
      {
        numero: 10,
        pubblicata: true,
        inizio: '',
        schede: [
          { id: 's10', squadraCasa: 'Atletico Montecorvo', squadraOspite: 'Polisportiva Sele', dataOra: '2026-11-22T13:30:00Z', stato: 'chiusa' as const, golCasa: 3, golOspite: 0, punteggio: 10.5 },
          { id: 's10b', squadraCasa: 'Nocera', squadraOspite: 'Angri', dataOra: '2026-11-22T15:30:00Z', stato: 'chiusa' as const, golCasa: 1, golOspite: 1, punteggio: 11 },
        ],
      },
    ],
  };

  it('prende i gol veri dal dettaglio e somma i punti della giornata', async () => {
    jest.mocked(leggiMieSchede).mockResolvedValue(schede);
    jest.mocked(leggiDettaglioPunteggio).mockResolvedValue({
      squadraCasa: 'Atletico Montecorvo',
      squadraOspite: 'Polisportiva Sele',
      golCasa: 2,
      golOspite: 1,
      totale: 10.5,
    } as DettaglioPunteggio);

    await expect(DashboardHomeControl.caricaGiornate('lega-1')).resolves.toEqual({
      stato: 'pronta',
      dati: {
        risultato: {
          numeroGiornata: 10,
          idScheda: 's10',
          squadraCasa: 'Atletico Montecorvo',
          squadraOspite: 'Polisportiva Sele',
          golCasa: 2,
          golOspite: 1,
          puntiScheda: 10.5,
        },
        ultimi: [{ numeroGiornata: 10, punti: 21.5 }],
        giornataInCorso: 11,
      },
    });
    expect(leggiDettaglioPunteggio).toHaveBeenCalledWith('s10');
  });

  it('senza giornate pubblicate non legge il dettaglio', async () => {
    jest.mocked(leggiMieSchede).mockResolvedValue({ lega: 'Lega Demo', giornate: [schede.giornate[0]] });

    await expect(DashboardHomeControl.caricaGiornate('lega-1')).resolves.toEqual({
      stato: 'pronta',
      dati: { risultato: null, ultimi: [], giornataInCorso: 11 },
    });
    expect(leggiDettaglioPunteggio).not.toHaveBeenCalled();
  });

  it('un errore diventa un messaggio', async () => {
    jest.mocked(leggiMieSchede).mockRejectedValue({ code: '42501' });

    await expect(DashboardHomeControl.caricaGiornate('lega-1')).resolves.toEqual({
      stato: 'errore',
      messaggio: MESSAGGI_HOME.giornate,
    });
  });
});
