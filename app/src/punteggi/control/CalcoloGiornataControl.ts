import {
  calcolaPunteggiGiornata,
  leggiGiornateDaCalcolare,
  pubblicaPunteggiGiornata,
  type GiornateDaCalcolare,
  type Pubblicazione,
  type Riepilogo,
} from '@/punteggi/dao/calcoloDao';
import {
  eDivieto,
  MESSAGGI,
  messaggioErroreCalcolo,
  messaggioErrorePubblicazione,
  validaSelezioneGiornata,
} from '@/punteggi/validazione/calcoloGiornata';

export type EsitoElencoGiornate =
  | ({ stato: 'pronto' } & GiornateDaCalcolare)
  | { stato: 'vietata' | 'non_disponibile'; messaggio: string };

export type EsitoCalcolo = { ok: true; riepilogo: Riepilogo } | { ok: false; errore: string };

export type EsitoPubblicazione =
  | { ok: true; pubblicazione: Pubblicazione }
  | { ok: false; errore: string };

// Calcolo (UC-FD-07, passi 1-6, card US_FD_26), pubblicazione dei punteggi
// e aggiornamento della classifica (passi 7 e 8, card US_FD_10).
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

  // Pubblica i punteggi salvati dall'ultimo calcolo, quelli del riepilogo.
  // Se non riesce la classifica resta com'era e si può riprovare (8.a).
  async pubblicaGiornata(idGiornata: string): Promise<EsitoPubblicazione> {
    try {
      return { ok: true, pubblicazione: await pubblicaPunteggiGiornata(idGiornata) };
    } catch (errore) {
      return { ok: false, errore: messaggioErrorePubblicazione(errore) };
    }
  },
};
