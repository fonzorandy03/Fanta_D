// Service della risposta a un invito (UC-FD-05 passi 5-8, 7.a, 6.a1).
// Stato e scadenza si controllano nel database, con la sua ora.
import type { DettagliInvito, InvitoDAO, StatoRisposta } from './InvitoDAO.ts';

/** UC-FD-05 6.a1, testo identico al RAD. */
export const MESSAGGIO_INVITO_NON_VALIDO = 'Invito non valido o scaduto';

const FORMATO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un link con un id non riconoscibile è un link non valido. */
export function idInvitoValido(idInvito: unknown): idInvito is string {
  return typeof idInvito === 'string' && FORMATO_ID.test(idInvito);
}

export type EsitoLettura = { ok: true; invito: DettagliInvito } | { ok: false };

export type EsitoRisposta = { ok: true; stato: StatoRisposta } | { ok: false };

export class GestioneInvitoService {
  private readonly invitoDAO: Pick<InvitoDAO, 'leggiInvito' | 'rispondiInvito'>;

  constructor(invitoDAO: Pick<InvitoDAO, 'leggiInvito' | 'rispondiInvito'>) {
    this.invitoDAO = invitoDAO;
  }

  async leggi(idInvito: unknown): Promise<EsitoLettura> {
    if (!idInvitoValido(idInvito)) return { ok: false };
    const invito = await this.invitoDAO.leggiInvito(idInvito);
    return invito ? { ok: true, invito } : { ok: false };
  }

  async rispondi(idInvito: unknown, accetta: boolean): Promise<EsitoRisposta> {
    if (!idInvitoValido(idInvito)) return { ok: false };
    const stato = await this.invitoDAO.rispondiInvito(idInvito, accetta);
    return stato ? { ok: true, stato } : { ok: false };
  }
}
