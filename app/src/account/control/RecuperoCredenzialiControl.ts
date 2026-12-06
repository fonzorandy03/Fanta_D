import { apriSessioneRecupero, inviaLinkRecupero, salvaNuovaPassword } from '@/account/dao/recuperoCredenzialiDao';
import { validaRegistrazione } from '@/account/validazione/registrazione';

export const CONFERMA_RECUPERO = "Se l'email è registrata, riceverai un link per reimpostare la password";
export const ERRORE_LINK_RECUPERO = 'Il link di recupero non è valido o è scaduto. Richiedine uno nuovo.';

type Esito = { ok: true } | { ok: false; errore: string };

export const RecuperoCredenzialiControl = {
  async richiediRecupero(email: string): Promise<Esito> {
    const indirizzo = email.trim();
    const { email: errore } = validaRegistrazione({
      nomeUtente: '', email: indirizzo, password: '', confermaPassword: '',
    });
    if (errore) return { ok: false, errore };
    try {
      await inviaLinkRecupero(indirizzo);
      return { ok: true };
    } catch {
      return { ok: false, errore: 'Impossibile inviare la richiesta. Riprova più tardi.' };
    }
  },

  async apriLink(codice?: string, flusso?: string): Promise<Esito> {
    if (!codice?.trim()) return { ok: false, errore: ERRORE_LINK_RECUPERO };
    try {
      await apriSessioneRecupero(codice, flusso);
      return { ok: true };
    } catch {
      return { ok: false, errore: ERRORE_LINK_RECUPERO };
    }
  },

  async impostaNuovaPassword(password: string, confermaPassword: string): Promise<Esito> {
    const errori = validaRegistrazione({ nomeUtente: '', email: '', password, confermaPassword });
    const errore = errori.password ?? errori.confermaPassword;
    if (errore) return { ok: false, errore };
    try {
      await salvaNuovaPassword(password);
      return { ok: true };
    } catch (causa) {
      if (typeof causa === 'object' && causa !== null && 'code' in causa && causa.code === 'same_password') {
        return { ok: false, errore: 'La nuova password deve essere diversa da quella attuale' };
      }
      return { ok: false, errore: 'Impossibile aggiornare la password. Riprova o richiedi un nuovo link.' };
    }
  },
};
