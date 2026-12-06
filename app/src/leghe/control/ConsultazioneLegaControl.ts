import { leggiLegheUtente, leggiMieLeghe, type LegaPartecipata } from '@/leghe/dao/legaDao';

export type LegaUtente = { id: string; nome: string; presidente: boolean };

export type EsitoLeghe = { ok: true; dati: LegaUtente[] | null } | { ok: false; errore: string };

export type { LegaPartecipata };

export type EsitoMieLeghe =
  | { ok: true; dati: LegaPartecipata[] | null }
  | { ok: false; errore: string };

const MESSAGGIO_ERRORE = 'Impossibile caricare le leghe.';

export const ConsultazioneLegaControl = {
  async consulta(idLega?: string): Promise<EsitoLeghe> {
    try {
      return { ok: true, dati: await leggiLegheUtente(idLega) };
    } catch {
      return { ok: false, errore: MESSAGGIO_ERRORE };
    }
  },

  /** Elenco "Le mie leghe" (FD-RF-25): dati è null se l'utente non è autenticato. */
  async consultaMieLeghe(): Promise<EsitoMieLeghe> {
    try {
      return { ok: true, dati: await leggiMieLeghe() };
    } catch {
      return { ok: false, errore: MESSAGGIO_ERRORE };
    }
  },
};
