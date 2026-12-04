// AccountService (SDD, Gestione Account): regole di UC-FD-04 tra il Controller e il DAO.
import type { AccountDAO, Squadra } from './dao.ts';

/** UC-FD-04 4.a1, testo identico al RAD e alla TCS (TC_1.5_1). */
export const MSG_SQUADRA_NON_SELEZIONATA = 'Seleziona una squadra del cuore dall’elenco';

/** UC-FD-04 5.a1: il RAD chiede di informare del problema e di invitare a riprovare. */
export const MSG_ERRORE_SALVATAGGIO = 'Non è stato possibile salvare la squadra del cuore. Riprova.';

/** Errore di lettura delle squadre: il RAD non dà un testo, questo è da approvare. */
export const MSG_ERRORE_CARICAMENTO = 'Non è stato possibile caricare le squadre. Riprova.';

export class AccountService {
  constructor(private readonly dao: AccountDAO) {}

  getElenco(): Promise<Squadra[]> {
    return this.dao.getElenco();
  }

  getSquadraDelCuore(utenteId: string): Promise<number | null> {
    return this.dao.getSquadraDelCuore(utenteId);
  }

  setSquadraDelCuore(utenteId: string, idSquadra: number): Promise<void> {
    return this.dao.setSquadraDelCuore(utenteId, idSquadra);
  }

  /**
   * UC-FD-04 passo 4: deve essere selezionata una squadra dell'elenco.
   * Restituisce il messaggio di 4.a1 oppure null se la selezione è valida.
   */
  verificaSelezione(idSquadra: number | null, squadre: Squadra[]): string | null {
    if (idSquadra === null) return MSG_SQUADRA_NON_SELEZIONATA;
    // Un id che non è nell'elenco equivale a nessuna squadra dell'elenco selezionata.
    if (!squadre.some((squadra) => squadra.id === idSquadra)) return MSG_SQUADRA_NON_SELEZIONATA;
    return null;
  }
}
