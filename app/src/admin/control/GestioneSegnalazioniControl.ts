import {
  inserisciSegnalazione, leggiSegnalazioni, salvaStatoSegnalazione, type StatoSegnalazione,
} from '@/admin/dao/segnalazioneDao';

export const LIMITE_DESCRIZIONE = 300;

type Esito = { ok: true } | { ok: false; errore: string };
type EsitoElenco = { ok: true; dati: Awaited<ReturnType<typeof leggiSegnalazioni>> } | { ok: false; errore: string };

export const GestioneSegnalazioniControl = {
  async inviaSegnalazione(descrizione: string): Promise<Esito> {
    const testo = descrizione.trim();
    if (!testo) return { ok: false, errore: 'Inserisci una descrizione.' };
    if (Array.from(testo).length > LIMITE_DESCRIZIONE) {
      return { ok: false, errore: 'La descrizione non può superare 300 caratteri.' };
    }

    try {
      await inserisciSegnalazione(testo);
      return { ok: true };
    } catch (errore) {
      if (errore instanceof Error && errore.message === 'sessione_richiesta') {
        return { ok: false, errore: 'Sessione non valida. Accedi di nuovo.' };
      }
      return { ok: false, errore: 'Non è stato possibile inviare la segnalazione. Riprova.' };
    }
  },

  async elencoSegnalazioni(pagina = 0): Promise<EsitoElenco> {
    try {
      return { ok: true, dati: await leggiSegnalazioni(pagina) };
    } catch {
      return { ok: false, errore: 'Non è stato possibile caricare le segnalazioni. Riprova.' };
    }
  },

  async aggiornaStato(
    idSegnalazione: string,
    stato: Exclude<StatoSegnalazione, 'aperta'>,
    statoAttuale: StatoSegnalazione,
  ): Promise<Esito> {
    try {
      if (await salvaStatoSegnalazione(idSegnalazione, stato, statoAttuale)) return { ok: true };
      return { ok: false, errore: 'Impossibile aggiornare la segnalazione. Ricarica l’elenco e riprova.' };
    } catch {
      return { ok: false, errore: 'Non è stato possibile aggiornare lo stato. Riprova.' };
    }
  },
};
