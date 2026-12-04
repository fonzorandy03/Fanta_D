// AccountController (SDD, Gestione Account): svolge il ruolo di GestioneSquadraControl del RAD (UC-FD-04).
import type { Squadra } from './dao.ts';
import {
  MSG_ERRORE_SALVATAGGIO,
  MSG_SQUADRA_NON_SELEZIONATA,
  type AccountService,
} from './service.ts';

export type Esito = { ok: true } | { ok: false; errore: string };

export class AccountController {
  constructor(private readonly service: AccountService) {}

  /**
   * UC-FD-04 passo 2 e 1.b2: elenco delle squadre e squadra del cuore attuale.
   * idSquadraCuore è null se l'utente non ha ancora una squadra salvata (TC_1.5_2).
   */
  async caricaSquadre(utenteId: string): Promise<{ squadre: Squadra[]; idSquadraCuore: number | null }> {
    const [squadre, idSquadraCuore] = await Promise.all([
      this.service.getElenco(),
      this.service.getSquadraDelCuore(utenteId),
    ]);
    return { squadre, idSquadraCuore };
  }

  /** UC-FD-04 passi 3–5, 1.b3–1.b4: verifica la selezione e sovrascrive la squadra salvata. */
  async salva(utenteId: string, idSquadra: number | null): Promise<Esito> {
    try {
      const squadre = await this.service.getElenco();
      const errore = this.service.verificaSelezione(idSquadra, squadre); // passo 4
      if (errore !== null || idSquadra === null) {
        // 4.a1: non si salva nulla, il profilo mantiene la squadra precedente
        return { ok: false, errore: errore ?? MSG_SQUADRA_NON_SELEZIONATA };
      }
      await this.service.setSquadraDelCuore(utenteId, idSquadra); // passo 5 / 1.b4
      return { ok: true };
    } catch {
      return { ok: false, errore: MSG_ERRORE_SALVATAGGIO }; // 5.a1
    }
  }
}
