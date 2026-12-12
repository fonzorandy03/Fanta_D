// Dashboard della Home (card US_FD_33 e US_FD_34, mockup FD-MU-6). Ogni
// sezione si legge da sola: se una lettura non riesce, le altre si vedono.
// Squadra del cuore e prossima partita in casa arrivano dal calendario della
// card US_FD_09 (useCalendarioCasalingo), non da qui.
import {
  giornataInCorso,
  MESSAGGI_HOME,
  posizioneMia,
  schedaDelRisultato,
  ultimiIncontri,
  type IncontroLega,
  type RisultatoGiornata,
} from '@/leghe/validazione/dashboardHome';
import { leggiClassifica } from '@/punteggi/dao/classificaDao';
import { leggiDettaglioPunteggio } from '@/punteggi/dao/dettaglioPunteggioDao';
import { leggiMieSchede } from '@/schede/dao/schedaDao';

export type { IncontroLega, RisultatoGiornata };

export type Sezione<T> = { stato: 'pronta'; dati: T } | { stato: 'errore'; messaggio: string };

export type DatiGiornate = {
  risultato: RisultatoGiornata | null;
  ultimi: IncontroLega[];
  giornataInCorso: number | null;
};

const pronta = <T>(dati: T): Sezione<T> => ({ stato: 'pronta', dati });
const errore = <T>(messaggio: string): Sezione<T> => ({ stato: 'errore', messaggio });

export const DashboardHomeControl = {
  /** Posizione dell'utente nella classifica della lega; null se non ci sono giornate pubblicate. */
  async caricaPosizione(idLega: string): Promise<Sezione<number | null>> {
    try {
      return pronta(posizioneMia(await leggiClassifica(idLega)));
    } catch {
      return errore(MESSAGGI_HOME.posizione);
    }
  },

  /** Risultato della giornata, ultimi incontri e giornata in corso, da una sola lettura delle schede. */
  async caricaGiornate(idLega: string): Promise<Sezione<DatiGiornate>> {
    try {
      const { giornate } = await leggiMieSchede(idLega);
      const scelta = schedaDelRisultato(giornate);
      let risultato: RisultatoGiornata | null = null;
      if (scelta) {
        // le schede hanno il pronostico: i gol veri sono nel dettaglio del punteggio
        const dettaglio = await leggiDettaglioPunteggio(scelta.scheda.id);
        risultato = {
          numeroGiornata: scelta.numeroGiornata,
          idScheda: scelta.scheda.id,
          squadraCasa: dettaglio.squadraCasa,
          squadraOspite: dettaglio.squadraOspite,
          golCasa: dettaglio.golCasa,
          golOspite: dettaglio.golOspite,
          puntiScheda: dettaglio.totale,
        };
      }
      return pronta({ risultato, ultimi: ultimiIncontri(giornate), giornataInCorso: giornataInCorso(giornate) });
    } catch {
      return errore(MESSAGGI_HOME.giornate);
    }
  },
};
