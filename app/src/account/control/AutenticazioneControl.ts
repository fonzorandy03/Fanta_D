import { accediConPassword } from '@/account/dao/accessoDao';
import { validaAccesso, type ErroriAccesso } from '@/account/validazione/accesso';

type EsitoAccesso =
  | { ok: true; dati: undefined }
  | { ok: false; errore: string }
  | { ok: false; erroriCampi: ErroriAccesso };

const ERRORE_ACCESSO = 'Impossibile accedere. Riprova più tardi.';

export const AutenticazioneControl = {
  async accedi(email: string, password: string): Promise<EsitoAccesso> {
    const erroriCampi = validaAccesso(email, password);
    if (Object.keys(erroriCampi).length > 0) return { ok: false, erroriCampi };

    try {
      const sessione = await accediConPassword(email.trim(), password);
      if (sessione) return { ok: true, dati: undefined };
    } catch (errore) {
      if (
        errore &&
        typeof errore === 'object' &&
        'code' in errore &&
        errore.code === 'invalid_credentials'
      ) {
        return { ok: false, errore: 'Email o password non corretti' };
      }
    }

    return { ok: false, errore: ERRORE_ACCESSO };
  },
};
