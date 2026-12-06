import {
  eliminaPartecipante,
  leggiPartecipantiLega,
  verificaRimozionePartecipante,
  type PartecipanteLega,
} from '@/leghe/dao/partecipazioneDao';

type Esito<T> = { ok: true; dati: T } | { ok: false; errore: string };

export const GestionePartecipantiControl = {
  async elencoPartecipanti(idLega: string): Promise<Esito<PartecipanteLega[]>> {
    try {
      return { ok: true, dati: await leggiPartecipantiLega(idLega) };
    } catch {
      return { ok: false, errore: 'Impossibile caricare i partecipanti. Riprova più tardi.' };
    }
  },

  async verificaRimozionePartecipante(
    idLega: string,
    idPartecipazione: string,
  ): Promise<Esito<boolean>> {
    try {
      return { ok: true, dati: await verificaRimozionePartecipante(idLega, idPartecipazione) };
    } catch {
      return { ok: false, errore: 'Impossibile verificare il partecipante. Riprova più tardi.' };
    }
  },

  async rimuoviPartecipante(idLega: string, idPartecipazione: string): Promise<Esito<void>> {
    try {
      await eliminaPartecipante(idLega, idPartecipazione);
      return { ok: true, dati: undefined };
    } catch {
      return { ok: false, errore: 'Impossibile rimuovere il partecipante. Riprova più tardi.' };
    }
  },
};
