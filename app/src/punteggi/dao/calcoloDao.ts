import type { RigaClassifica } from '@/punteggi/dao/classificaDao';

export type GiornataDaCalcolare = {
  id: string;
  numero: number;
  // già calcolata ma non ancora pubblicata
  calcolata: boolean;
  statisticheDisponibili: boolean;
  partiteSenzaStatistiche: string[];
};

export type GiornateDaCalcolare = { lega: string; giornate: GiornataDaCalcolare[] };

export type SchedaCalcolata = {
  id: string;
  partecipante: string;
  nomeSquadra: string | null;
  squadraCasa: string;
  squadraOspite: string;
  golCasa: number;
  golOspite: number;
  // null quando la scheda non è stata compilata
  pronostico: { golCasa: number; golOspite: number } | null;
  puntiPronostico: number;
  puntiCalciatori: number;
  totale: number;
};

export type Riepilogo = { idGiornata: string; numero: number; schede: SchedaCalcolata[] };

// riga della classifica aggiornata dalla pubblicazione: in più i punti
// presi nella giornata appena pubblicata
export type RigaPubblicata = RigaClassifica & { puntiGiornata: number };

export type Pubblicazione = {
  idGiornata: string;
  numero: number;
  dataAggiornamento: string;
  classifica: RigaPubblicata[];
};

type RispostaElenco = {
  lega: string;
  giornate: {
    id: string;
    numero: number;
    calcolata: boolean;
    statistiche_disponibili: boolean;
    partite_senza_statistiche: string[];
  }[];
};

type RispostaCalcolo = {
  giornata_id: string;
  numero: number;
  schede: {
    id: string;
    partecipante: string;
    nome_squadra: string | null;
    squadra_casa: string;
    squadra_ospite: string;
    gol_casa: number;
    gol_ospite: number;
    gol_casa_pronostico: number | null;
    gol_ospite_pronostico: number | null;
    punti_pronostico: number;
    punti_calciatori: number;
    totale: number;
  }[];
};

type RispostaPubblicazione = {
  giornata_id: string;
  numero: number;
  data_aggiornamento: string;
  classifica: {
    posizione: number;
    partecipante: string;
    nome_squadra: string | null;
    punti_totali: number;
    punti_giornata: number;
  }[];
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function leggiGiornateDaCalcolare(idLega: string): Promise<GiornateDaCalcolare> {
  const { data, error } = await client().rpc('giornate_da_calcolare', { p_lega_id: idLega });

  if (error) throw error;

  const risposta = data as RispostaElenco;
  return {
    lega: risposta.lega,
    giornate: risposta.giornate.map((giornata) => ({
      id: giornata.id,
      numero: giornata.numero,
      calcolata: giornata.calcolata,
      statisticheDisponibili: giornata.statistiche_disponibili,
      partiteSenzaStatistiche: giornata.partite_senza_statistiche,
    })),
  };
}

export async function calcolaPunteggiGiornata(idGiornata: string): Promise<Riepilogo> {
  const { data, error } = await client().rpc('calcola_giornata', { p_giornata_id: idGiornata });

  if (error) throw error;

  const risposta = data as RispostaCalcolo;
  return {
    idGiornata: risposta.giornata_id,
    numero: risposta.numero,
    schede: risposta.schede.map((scheda) => ({
      id: scheda.id,
      partecipante: scheda.partecipante,
      nomeSquadra: scheda.nome_squadra,
      squadraCasa: scheda.squadra_casa,
      squadraOspite: scheda.squadra_ospite,
      golCasa: scheda.gol_casa,
      golOspite: scheda.gol_ospite,
      pronostico:
        scheda.gol_casa_pronostico === null || scheda.gol_ospite_pronostico === null
          ? null
          : { golCasa: scheda.gol_casa_pronostico, golOspite: scheda.gol_ospite_pronostico },
      puntiPronostico: scheda.punti_pronostico,
      puntiCalciatori: scheda.punti_calciatori,
      totale: scheda.totale,
    })),
  };
}

export async function pubblicaPunteggiGiornata(idGiornata: string): Promise<Pubblicazione> {
  const { data, error } = await client().rpc('pubblica_giornata', { p_giornata_id: idGiornata });

  if (error) throw error;

  const risposta = data as RispostaPubblicazione;
  return {
    idGiornata: risposta.giornata_id,
    numero: risposta.numero,
    dataAggiornamento: risposta.data_aggiornamento,
    classifica: risposta.classifica.map((riga) => ({
      posizione: riga.posizione,
      partecipante: riga.partecipante,
      nomeSquadra: riga.nome_squadra,
      puntiTotali: riga.punti_totali,
      puntiGiornata: riga.punti_giornata,
    })),
  };
}
