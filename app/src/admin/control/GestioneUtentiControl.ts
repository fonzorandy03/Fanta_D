import { leggiUtenti } from '@/admin/dao/utentiDao';

type EsitoUtenti =
  | { ok: true; dati: Awaited<ReturnType<typeof leggiUtenti>> }
  | { ok: false; errore: string };

export const GestioneUtentiControl = {
  async elencoUtenti(pagina = 0): Promise<EsitoUtenti> {
    try {
      return { ok: true, dati: await leggiUtenti(pagina) };
    } catch {
      return { ok: false, errore: 'Impossibile caricare gli utenti registrati. Riprova.' };
    }
  },
};
