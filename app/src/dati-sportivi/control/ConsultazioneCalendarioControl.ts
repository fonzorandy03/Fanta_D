import { GestioneSquadraControl, type Squadra } from '@/account/control/GestioneSquadraControl';
import { leggiPartiteInCasa, leggiProssimePartiteInCasa } from '@/dati-sportivi/dao/calendarioDao';
import {
  intervalloMese,
  MESSAGGI_CALENDARIO,
  type Mese,
  type PartitaInCasa,
} from '@/dati-sportivi/validazione/calendario';

export const PROSSIME_PARTITE = 20;

export type EsitoCalendario =
  | { stato: 'senza_squadra' }
  | {
      stato: 'pronto';
      squadra: Squadra;
      mese: Mese;
      // tutte le partite in casa del mese, anche quelle già giocate
      partiteMese: PartitaInCasa[];
      // da adesso in poi; vuoto se non ce ne sono
      prossime: PartitaInCasa[];
    }
  | { stato: 'errore'; messaggio: string };

export type EsitoMese = { ok: true; partite: PartitaInCasa[] } | { ok: false; errore: string };

// Consultazione del calendario delle partite in casa della squadra del cuore
// (FD-RF-09, UC-FD-04): la squadra e le sue partite arrivano insieme, così
// chi mostra il calendario non vede mai il nome di una squadra con le partite
// di un'altra.
export const ConsultazioneCalendarioControl = {
  async caricaCalendario(mese: Mese, adesso: Date = new Date()): Promise<EsitoCalendario> {
    try {
      const squadra = await GestioneSquadraControl.caricaSquadraCuore();
      if (!squadra.ok) return { stato: 'errore', messaggio: MESSAGGI_CALENDARIO.nonDisponibile };
      if (!squadra.squadra) return { stato: 'senza_squadra' };

      const { da, a } = intervalloMese(mese);
      const [partiteMese, prossime] = await Promise.all([
        leggiPartiteInCasa(squadra.squadra.id, da, a),
        leggiProssimePartiteInCasa(squadra.squadra.id, adesso, PROSSIME_PARTITE),
      ]);
      return { stato: 'pronto', squadra: squadra.squadra, mese, partiteMese, prossime };
    } catch {
      return { stato: 'errore', messaggio: MESSAGGI_CALENDARIO.nonDisponibile };
    }
  },

  // le frecce della vista mensile: la squadra è già nota a chi la chiama
  async caricaMese(squadraId: number, mese: Mese): Promise<EsitoMese> {
    try {
      const { da, a } = intervalloMese(mese);
      return { ok: true, partite: await leggiPartiteInCasa(squadraId, da, a) };
    } catch {
      return { ok: false, errore: MESSAGGI_CALENDARIO.nonDisponibile };
    }
  },
};
