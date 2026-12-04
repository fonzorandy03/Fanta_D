// Service della dashboard nella Home (FD-RF-33, SC_FD_09).
import type { DashboardDAO, RigaPartecipazione } from './DashboardDAO.ts';

export type DashboardLega = {
  id: string;
  nome: string;
  /** null finché la lega non ha nessuna giornata pubblicata. */
  classifica: { posizione: number; punteggioTotale: number } | null;
  /** null se l'utente non ha schede in nessuna giornata pubblicata. */
  risultato: { numeroGiornata: number; punteggio: number } | null;
};

export type DashboardSquadraCuore = {
  nome: string;
  prossimaPartitaInCasa: { avversaria: string; dataOra: string; numeroGiornata: number } | null;
};

export type DatiDashboard = {
  leghe: DashboardLega[];
  squadraCuore: DashboardSquadraCuore | null;
};

type LettureDashboard = Pick<
  DashboardDAO,
  | 'partecipazioniUtente'
  | 'classificheUtente'
  | 'giornatePubblicate'
  | 'punteggiPubblicati'
  | 'squadraCuore'
  | 'prossimaPartitaInCasa'
>;

export class ConsultazioneDashboardService {
  private readonly dao: LettureDashboard;
  private readonly adesso: () => Date;

  constructor(dao: LettureDashboard, adesso: () => Date = () => new Date()) {
    this.dao = dao;
    this.adesso = adesso;
  }

  async datiDashboard(utenteId: string): Promise<DatiDashboard> {
    const [leghe, squadraCuore] = await Promise.all([
      this.leghe(utenteId),
      this.squadraCuore(utenteId),
    ]);
    return { leghe, squadraCuore };
  }

  private async leghe(utenteId: string): Promise<DashboardLega[]> {
    const [partecipazioni, classifiche] = await Promise.all([
      this.dao.partecipazioniUtente(utenteId),
      this.dao.classificheUtente(utenteId),
    ]);

    return Promise.all(partecipazioni.map(async (partecipazione) => {
      const { id, nome } = partecipazione.lega;
      const giornate = await this.dao.giornatePubblicate(id);
      // TC_4.3_2: senza punteggi pubblicati non c'è ancora una classifica da mostrare
      if (giornate.length === 0) return { id, nome, classifica: null, risultato: null };

      const riga = classifiche.find((classifica) => classifica.lega_id === id);
      return {
        id,
        nome,
        classifica: riga
          ? { posizione: riga.posizione, punteggioTotale: Number(riga.punteggio_totale) }
          : null,
        risultato: await this.ultimoRisultato(partecipazione, giornate),
      };
    }));
  }

  /** Somma delle schede nell'ultima giornata pubblicata in cui l'utente ne ha. */
  private async ultimoRisultato(
    partecipazione: RigaPartecipazione,
    giornate: { id: string; numero: number }[],
  ): Promise<DashboardLega['risultato']> {
    const schede = await this.dao.punteggiPubblicati(
      partecipazione.id,
      giornate.map((giornata) => giornata.id),
    );
    // le giornate arrivano dalla più recente
    const ultima = giornate.find((giornata) =>
      schede.some((scheda) => scheda.giornata_id === giornata.id)
    );
    if (!ultima) return null;

    const punteggio = schede
      .filter((scheda) => scheda.giornata_id === ultima.id)
      .reduce((somma, scheda) => somma + Number(scheda.punteggio ?? 0), 0);
    return { numeroGiornata: ultima.numero, punteggio };
  }

  private async squadraCuore(utenteId: string): Promise<DashboardSquadraCuore | null> {
    const squadra = await this.dao.squadraCuore(utenteId);
    if (!squadra) return null;

    const partita = await this.dao.prossimaPartitaInCasa(squadra.id, this.adesso());
    return {
      nome: squadra.nome,
      prossimaPartitaInCasa: partita
        ? {
          avversaria: partita.ospite.nome,
          dataOra: partita.data_ora,
          numeroGiornata: partita.numero_giornata,
        }
        : null,
    };
  }
}
