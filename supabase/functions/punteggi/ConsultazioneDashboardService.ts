// Service della dashboard nella Home (FD-RF-33, SC_FD_09).
import type { DashboardDAO, RigaPartecipazione, RigaSquadra } from './DashboardDAO.ts';

export type SchedaRisultato = {
  idPartita: number;
  squadraCasa: string;
  squadraOspite: string;
  golCasa: number | null;
  golOspite: number | null;
  punteggio: number;
};

export type DashboardLega = {
  id: string;
  nome: string;
  girone: string;
  /** null finché la lega non ha nessuna giornata pubblicata. */
  classifica: { posizione: number; punteggioTotale: number } | null;
  /** null se l'utente non ha schede in nessuna giornata pubblicata. */
  risultato: { numeroGiornata: number; punteggio: number; schede: SchedaRisultato[] } | null;
};

export type DashboardSquadraCuore = {
  nome: string;
  prossimaPartitaInCasa: { avversaria: string; dataOra: string; numeroGiornata: number } | null;
};

export type DatiDashboard = {
  nomeUtente: string;
  leghe: DashboardLega[];
  squadraCuore: DashboardSquadraCuore | null;
};

type LettureDashboard = Pick<
  DashboardDAO,
  | 'partecipazioniUtente'
  | 'classificheUtente'
  | 'giornatePubblicate'
  | 'punteggiPubblicati'
  | 'partiteConRisultato'
  | 'profiloUtente'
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
    const [leghe, profilo] = await Promise.all([
      this.leghe(utenteId),
      this.dao.profiloUtente(utenteId),
    ]);
    return {
      nomeUtente: profilo.nome_utente,
      leghe,
      squadraCuore: await this.squadraCuore(profilo.squadra),
    };
  }

  private async leghe(utenteId: string): Promise<DashboardLega[]> {
    const [partecipazioni, classifiche] = await Promise.all([
      this.dao.partecipazioniUtente(utenteId),
      this.dao.classificheUtente(utenteId),
    ]);

    return Promise.all(partecipazioni.map(async (partecipazione) => {
      const { id, nome } = partecipazione.lega;
      const girone = partecipazione.lega.girone.nome;
      const giornate = await this.dao.giornatePubblicate(id);
      // TC_4.3_2: senza punteggi pubblicati non c'è ancora una classifica da mostrare
      if (giornate.length === 0) return { id, nome, girone, classifica: null, risultato: null };

      const riga = classifiche.find((classifica) => classifica.lega_id === id);
      return {
        id,
        nome,
        girone,
        classifica: riga
          ? { posizione: riga.posizione, punteggioTotale: Number(riga.punteggio_totale) }
          : null,
        risultato: await this.ultimoRisultato(partecipazione, giornate),
      };
    }));
  }

  /** Schede e totale dell'ultima giornata pubblicata in cui l'utente ne ha. */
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

    const punteggi = new Map(
      schede
        .filter((scheda) => scheda.giornata_id === ultima.id)
        .map((scheda) => [scheda.partita_id, Number(scheda.punteggio ?? 0)]),
    );
    const partite = await this.dao.partiteConRisultato([...punteggi.keys()]);
    const righe = partite.map((partita) => ({
      idPartita: partita.id,
      squadraCasa: partita.casa.nome,
      squadraOspite: partita.ospite.nome,
      golCasa: partita.gol_casa,
      golOspite: partita.gol_ospite,
      punteggio: punteggi.get(partita.id) ?? 0,
    }));
    return {
      numeroGiornata: ultima.numero,
      punteggio: righe.reduce((somma, riga) => somma + riga.punteggio, 0),
      schede: righe,
    };
  }

  private async squadraCuore(squadra: RigaSquadra | null): Promise<DashboardSquadraCuore | null> {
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
