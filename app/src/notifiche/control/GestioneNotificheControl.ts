import { aggiornaNotificaLetta, contaNotificheNonLette, leggiNotifiche } from '@/notifiche/dao/notificaDao';

type Esito<T> = { ok: true; dati: T } | { ok: false; errore: string };

export const GestioneNotificheControl = {
  async elencoNotifiche(pagina = 0): Promise<Esito<Awaited<ReturnType<typeof leggiNotifiche>>>> {
    try {
      return { ok: true, dati: await leggiNotifiche(pagina) };
    } catch {
      return { ok: false, errore: 'Impossibile caricare le notifiche. Riprova.' };
    }
  },

  async contaNonLette(): Promise<Esito<number>> {
    try {
      return { ok: true, dati: await contaNotificheNonLette() };
    } catch {
      return { ok: false, errore: 'Impossibile contare le notifiche non lette.' };
    }
  },

  async segnaComeLetta(idNotifica: string): Promise<Esito<undefined>> {
    try {
      await aggiornaNotificaLetta(idNotifica);
      return { ok: true, dati: undefined };
    } catch {
      return { ok: false, errore: 'Impossibile segnare la notifica come letta. Riprova.' };
    }
  },
};
