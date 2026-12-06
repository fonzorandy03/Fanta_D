// UC-FD-04: scelta della squadra del cuore, al passo 2 della registrazione
// (US_FD_31) e, in seguito, dal profilo (US_FD_13).
import { leggiSquadraCuore, leggiSquadre, salvaSquadraCuore } from '@/account/dao/squadraCuoreDao';
import { notificaSquadraCuoreCambiata } from '@/account/control/SquadraCuoreCambiata';
import { MESSAGGIO_SQUADRA, validaSquadraCuore, type Squadra } from '@/account/validazione/squadraCuore';

export { MESSAGGIO_SQUADRA, type Squadra };

export const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';
export const MESSAGGIO_CARICAMENTO = 'Impossibile caricare le squadre di Serie D.';

export type EsitoSceltaSquadra =
  | { ok: true; squadre: Squadra[]; squadraCuoreId?: number }
  | { ok: false; errore: string };

export type EsitoSalvataggioSquadra = { ok: true } | { ok: false; errore: string };

export type EsitoSquadraCuore = { ok: true; squadra?: Squadra } | { ok: false; errore: string };

export const GestioneSquadraControl = {
  // US_FD_13, 1.b1: la squadra salvata, mostrata nel Profilo (mockup FD-MU-4)
  async caricaSquadraCuore(): Promise<EsitoSquadraCuore> {
    const esito = await this.caricaSceltaSquadra();
    if (!esito.ok) return esito;
    return { ok: true, squadra: esito.squadre.find((squadra) => squadra.id === esito.squadraCuoreId) };
  },

  // passo 2 e 1.b2: l'elenco delle squadre e quella già salvata, se c'è
  async caricaSceltaSquadra(): Promise<EsitoSceltaSquadra> {
    try {
      const [squadre, squadraCuoreId] = await Promise.all([leggiSquadre(), leggiSquadraCuore()]);
      return { ok: true, squadre, squadraCuoreId };
    } catch {
      return { ok: false, errore: MESSAGGIO_CARICAMENTO };
    }
  },

  // passi 4-5 e 1.b4: verifica la scelta e la salva, sovrascrivendo la precedente.
  // 4.a1: senza squadra dell'elenco non salva. 5.a1: se il salvataggio non
  // riesce il profilo resta com'era.
  async salvaSquadraCuore(
    squadraId: number | undefined,
    squadre: readonly Squadra[],
  ): Promise<EsitoSalvataggioSquadra> {
    const errore = validaSquadraCuore(squadraId, squadre);
    if (errore !== undefined || squadraId === undefined) {
      return { ok: false, errore: errore ?? MESSAGGIO_SQUADRA };
    }

    try {
      await salvaSquadraCuore(squadraId);
    } catch {
      return { ok: false, errore: MESSAGGIO_SALVATAGGIO };
    }

    // la squadra è salvata: chi mostra dati che ne dipendono (calendario delle
    // partite in casa) li ricarica subito
    notificaSquadraCuoreCambiata();
    return { ok: true };
  },
};
