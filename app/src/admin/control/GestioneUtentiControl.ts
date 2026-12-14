import { eliminaUtente, leggiUtenti } from '@/admin/dao/utentiDao';

type EsitoUtenti =
  | { ok: true; dati: Awaited<ReturnType<typeof leggiUtenti>> }
  | { ok: false; errore: string };

type EsitoEliminazione = { ok: true } | { ok: false; errore: string };

const erroriEliminazione = new Map([
  ['utente_presidente', 'Impossibile eliminare un utente che è presidente di una lega.'],
  ['account_proprio', 'Non puoi eliminare il tuo account amministratore.'],
  ['amministratore_richiesto', 'Solo un amministratore può eliminare un utente.'],
  ['sessione_richiesta', 'Sessione non valida. Accedi di nuovo.'],
]);

export const GestioneUtentiControl = {
  async elencoUtenti(pagina = 0): Promise<EsitoUtenti> {
    try {
      return { ok: true, dati: await leggiUtenti(pagina) };
    } catch {
      return { ok: false, errore: 'Impossibile caricare gli utenti registrati. Riprova.' };
    }
  },

  async eliminaUtente(idUtente: string): Promise<EsitoEliminazione> {
    try {
      await eliminaUtente(idUtente);
      return { ok: true };
    } catch (errore) {
      const codice = errore instanceof Error ? errore.message : '';
      return { ok: false, errore: erroriEliminazione.get(codice) ?? 'Non è stato possibile eliminare l’utente.' };
    }
  },
};
