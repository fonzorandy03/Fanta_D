import { leggiPartecipanti, type MembroLega } from '@/leghe/dao/legaDao';

export const MESSAGGIO_PARTECIPANTI = 'Impossibile caricare i partecipanti.';

export type EsitoPartecipanti = { ok: true; membri: MembroLega[] } | { ok: false; errore: string };

export const PartecipantiLegaControl = {
  async consulta(idLega: string): Promise<EsitoPartecipanti> {
    try {
      return { ok: true, membri: await leggiPartecipanti(idLega) };
    } catch {
      return { ok: false, errore: MESSAGGIO_PARTECIPANTI };
    }
  },
};
