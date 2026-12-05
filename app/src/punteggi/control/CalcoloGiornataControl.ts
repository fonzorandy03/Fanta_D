import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  type GiornateDaCalcolare,
  type Riepilogo,
} from '@/punteggi/dao/calcoloDao';
import {
  eDivieto,
  MESSAGGI,
  messaggioErroreCalcolo,
  validaSelezioneGiornata,
} from '@/punteggi/validazione/calcoloGiornata';

export type EsitoElencoGiornate =
  | ({ stato: 'pronto' } & GiornateDaCalcolare)
  | { stato: 'vietata' | 'non_disponibile'; messaggio: string };

export type EsitoCalcolo = { ok: true; riepilogo: Riepilogo } | { ok: false; errore: string };

// La pubblicazione dei punteggi e l'aggiornamento della classifica
// (UC-FD-07, passi 7 e 8, card US_FD_10) vanno aggiunti qui.
export const CalcoloGiornataControl = {
  async elencaGiornateDaCalcolare(idLega: string): Promise<EsitoElencoGiornate> {
    try {
      return { stato: 'pronto', ...(await leggiGiornateDaCalcolare(idLega)) };
    } catch (errore) {
      return eDivieto(errore)
        ? { stato: 'vietata', messaggio: MESSAGGI.soloPresidente }
        : { stato: 'non_disponibile', messaggio: MESSAGGI.elencoNonDisponibile };
    }
  },

  async calcolaGiornata(idGiornata: string | undefined): Promise<EsitoCalcolo> {
    const erroreSelezione = validaSelezioneGiornata(idGiornata);
    if (erroreSelezione || !idGiornata) {
      return { ok: false, errore: erroreSelezione ?? MESSAGGI.nessunaGiornata };
    }

    try {
      return { ok: true, riepilogo: await calcolaPunteggiGiornata(idGiornata) };
    } catch (errore) {
      return { ok: false, errore: messaggioErroreCalcolo(errore) };
    }
  },
};
