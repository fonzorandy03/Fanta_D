import {
  decidiRichiestaLega,
  inviaInvitoEmail,
  leggiInviti,
  leggiInvito,
  leggiRichiesteLega,
  rispondiInvito,
  type DettagliInvito,
  type InvitoInviato,
  type RichiestaPartecipazione,
  type StatoRisposta,
} from '@/leghe/dao/invitoDao';
import { validaEmailInvito } from '@/leghe/validazione/emailInvito';

type Esito<T> = { ok: true; dati: T } | { ok: false; errore: string };

const EMAIL_NON_VALIDA = 'Inserisci un indirizzo email valido';
const ACCESSO_NEGATO = 'Solo il Presidente della lega può invitare utenti';
const INVIO_FALLITO = 'Impossibile inviare l’invito. Riprova più tardi.';

const messaggiInvio = new Map([
  ['email_non_valida', EMAIL_NON_VALIDA],
  ['presidente_richiesto', ACCESSO_NEGATO],
  ['destinatario_assente', 'Nessun utente registrato con questa email'],
  ['invito_duplicato', 'L’utente fa già parte della lega o ha già un invito in attesa'],
]);

const ACCESSO_RICHIESTE_NEGATO = 'Solo il Presidente della lega può gestire le richieste.';

async function decidiRichiesta(idInvito: string, accetta: boolean): Promise<Esito<void>> {
  try {
    await decidiRichiestaLega(idInvito, accetta);
    return { ok: true, dati: undefined };
  } catch (errore) {
    const codice = errore instanceof Error ? errore.message : '';
    if (codice === 'presidente_richiesto') return { ok: false, errore: ACCESSO_RICHIESTE_NEGATO };
    if (codice === 'richiesta_non_disponibile') {
      return { ok: false, errore: 'La richiesta non è più in attesa di approvazione.' };
    }
    return { ok: false, errore: 'Impossibile aggiornare la richiesta. Riprova più tardi.' };
  }
}

/** UC-FD-05 6.a1, testo del RAD. */
export const INVITO_NON_VALIDO = 'Invito non valido o scaduto';
export const ACCESSO_INVITO_RICHIESTO = 'Accedi per vedere l’invito, poi riapri il link.';
export const RISPOSTA_INVITO_FALLITA = 'Operazione non riuscita. Riprova più tardi.';

const FORMATO_ID_INVITO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function erroreInvito(errore: unknown): { ok: false; errore: string } {
  const codice = errore instanceof Error ? errore.message : '';
  return {
    ok: false,
    errore: codice === 'non_autenticato' ? ACCESSO_INVITO_RICHIESTO : RISPOSTA_INVITO_FALLITA,
  };
}

export const GestioneInvitoControl = {
  async inviaInvito(idLega: string, emailDestinatario: string): Promise<Esito<string>> {
    const email = validaEmailInvito(emailDestinatario);
    if (!email) return { ok: false, errore: EMAIL_NON_VALIDA };

    try {
      return { ok: true, dati: await inviaInvitoEmail(idLega, email) };
    } catch (errore) {
      const codice = errore instanceof Error ? errore.message : '';
      return { ok: false, errore: messaggiInvio.get(codice) ?? INVIO_FALLITO };
    }
  },

  async elencoInviti(idLega: string): Promise<Esito<InvitoInviato[]>> {
    try {
      return { ok: true, dati: await leggiInviti(idLega) };
    } catch (errore) {
      return {
        ok: false,
        errore: errore instanceof Error && errore.message === 'presidente_richiesto'
          ? ACCESSO_NEGATO : 'Impossibile caricare gli inviti. Riprova più tardi.',
      };
    }
  },

  async elencoRichieste(idLega: string): Promise<Esito<RichiestaPartecipazione[]>> {
    try {
      return { ok: true, dati: await leggiRichiesteLega(idLega) };
    } catch (errore) {
      return {
        ok: false,
        errore: errore instanceof Error && errore.message === 'presidente_richiesto'
          ? ACCESSO_RICHIESTE_NEGATO : 'Impossibile caricare le richieste. Riprova più tardi.',
      };
    }
  },

  accettaRichiesta(idInvito: string): Promise<Esito<void>> {
    return decidiRichiesta(idInvito, true);
  },

  rifiutaRichiesta(idInvito: string): Promise<Esito<void>> {
    return decidiRichiesta(idInvito, false);
  },

  /** UC-FD-05 passi 5-6 e 6.a1: un link con un id non riconoscibile non è valido. */
  async leggiInvito(idInvito: string): Promise<Esito<DettagliInvito>> {
    if (!FORMATO_ID_INVITO.test(idInvito)) return { ok: false, errore: INVITO_NON_VALIDO };
    try {
      const invito = await leggiInvito(idInvito);
      return invito ? { ok: true, dati: invito } : { ok: false, errore: INVITO_NON_VALIDO };
    } catch (errore) {
      return erroreInvito(errore);
    }
  },

  /** UC-FD-05 passi 7-8 (accetta) e 7.a (rifiuta). */
  async rispondiInvito(idInvito: string, accetta: boolean): Promise<Esito<StatoRisposta>> {
    if (!FORMATO_ID_INVITO.test(idInvito)) return { ok: false, errore: INVITO_NON_VALIDO };
    try {
      const stato = await rispondiInvito(idInvito, accetta);
      return stato ? { ok: true, dati: stato } : { ok: false, errore: INVITO_NON_VALIDO };
    } catch (errore) {
      return erroreInvito(errore);
    }
  },
};
