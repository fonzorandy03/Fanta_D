// Service della consultazione delle leghe a cui l'utente partecipa (FD-RF-25).
import type { LegaDAO } from './LegaDAO.ts';

/** Dati di una lega mostrati nell'elenco della Home (mockup FD-MU-6). */
export type LegaPartecipata = {
  id: string;
  nome: string;
  girone: string;
  partecipanti: number;
  presidente: boolean;
};

export class ConsultazioneLegheService {
  private readonly legaDAO: Pick<LegaDAO, 'partecipazioniUtente'>;

  constructor(legaDAO: Pick<LegaDAO, 'partecipazioniUtente'>) {
    this.legaDAO = legaDAO;
  }

  /**
   * Solo le leghe con una riga in partecipazione: inviti e richieste in attesa
   * stanno in invito, quindi non compaiono e non entrano nel conteggio.
   */
  async leghePartecipate(utenteId: string): Promise<LegaPartecipata[]> {
    const partecipazioni = await this.legaDAO.partecipazioniUtente(utenteId);
    return partecipazioni.map(({ ruolo, lega }) => ({
      id: lega.id,
      nome: lega.nome,
      girone: lega.girone.nome,
      partecipanti: lega.partecipazione[0].count,
      presidente: ruolo === 'presidente',
    }));
  }
}
