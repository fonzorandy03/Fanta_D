import { leggiLegheUtente } from '@/leghe/dao/legaDao';

export type LegaUtente = { id: string; nome: string; presidente: boolean };

export type EsitoLeghe = { ok: true; dati: LegaUtente[] | null } | { ok: false; errore: string };

export const ConsultazioneLegaControl = {
  async consulta(idLega?: string): Promise<EsitoLeghe> {
    try {
      return { ok: true, dati: await leggiLegheUtente(idLega) };
    } catch {
      return { ok: false, errore: 'Impossibile caricare le leghe.' };
    }
  },
};
