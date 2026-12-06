import {
  leggiDettaglioPunteggio,
  type DettaglioPunteggio,
} from '@/punteggi/dao/dettaglioPunteggioDao';
import { eDivieto } from '@/punteggi/validazione/calcoloGiornata';
import { MESSAGGI_DETTAGLIO } from '@/punteggi/validazione/dettaglioPunteggio';

export type EsitoDettaglio =
  | ({ stato: 'pronto' } & DettaglioPunteggio)
  | { stato: 'vietata' | 'non_pubblicato' | 'non_disponibile'; messaggio: string };

function messaggioDelServer(errore: unknown): string | undefined {
  return errore && typeof errore === 'object' && 'message' in errore && typeof errore.message === 'string'
    ? errore.message
    : undefined;
}

// Consultazione del dettaglio dei punteggi di una scheda (FD-RF-08): come sono
// stati assegnati i punti, una volta pubblicata la giornata.
export const ConsultazionePunteggiControl = {
  async consultaDettaglio(idScheda: string): Promise<EsitoDettaglio> {
    try {
      return { stato: 'pronto', ...(await leggiDettaglioPunteggio(idScheda)) };
    } catch (errore) {
      if (eDivieto(errore)) return { stato: 'vietata', messaggio: MESSAGGI_DETTAGLIO.soloPartecipanti };
      if (messaggioDelServer(errore) === MESSAGGI_DETTAGLIO.nonPubblicati) {
        return { stato: 'non_pubblicato', messaggio: MESSAGGI_DETTAGLIO.nonPubblicati };
      }
      return { stato: 'non_disponibile', messaggio: MESSAGGI_DETTAGLIO.nonDisponibile };
    }
  },
};
