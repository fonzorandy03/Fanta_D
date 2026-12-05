import { creaAccount } from '@/account/dao/registrazioneDao';
import {
  validaRegistrazione,
  type DatiRegistrazione,
  type ErroriRegistrazione,
} from '@/account/validazione/registrazione';

export type EsitoRegistrazione =
  | { ok: true; dati: { stato: 'autenticato' | 'conferma-email' } }
  | { ok: false; errore: string }
  | { ok: false; erroriCampi: ErroriRegistrazione };

const ACCOUNT_ESISTENTE = 'Email o nome utente già in uso';
const ERRORE_SALVATAGGIO = 'Si è verificato un errore durante il salvataggio. Riprova più tardi.';

export const RegistrazioneControl = {
  async registra(dati: DatiRegistrazione): Promise<EsitoRegistrazione> {
    const erroriCampi = validaRegistrazione(dati);
    if (Object.keys(erroriCampi).length > 0) return { ok: false, erroriCampi };

    try {
      const { user, session } = await creaAccount(dati);
      if (session) return { ok: true, dati: { stato: 'autenticato' } };
      if (user?.identities?.length === 0) return { ok: false, errore: ACCOUNT_ESISTENTE };
      if (user) return { ok: true, dati: { stato: 'conferma-email' } };
      return { ok: false, errore: ERRORE_SALVATAGGIO };
    } catch (errore) {
      if (errore && typeof errore === 'object' && 'code' in errore &&
          ['user_already_exists', 'email_exists', 'nome_utente_in_uso'].some((codice) => codice === errore.code)) {
        return { ok: false, errore: ACCOUNT_ESISTENTE };
      }
      return { ok: false, errore: ERRORE_SALVATAGGIO };
    }
  },
};
