export type StatoScheda = 'da_compilare' | 'salvata' | 'chiusa';
export type Ruolo = 'portiere' | 'difensore' | 'centrocampista' | 'attaccante';

export type SchedaInElenco = {
  id: string;
  squadraCasa: string;
  squadraOspite: string;
  dataOra: string;
  stato: StatoScheda;
  golCasa: number | null;
  golOspite: number | null;
  // solo a giornata pubblicata: prima il server non lo manda
  punteggio?: number | null;
};

export type GiornataDiSchede = {
  numero: number;
  // true quando i punteggi della giornata sono stati pubblicati
  pubblicata: boolean;
  // primo calcio d'inizio della giornata: da allora le schede sono chiuse
  inizio: string;
  schede: SchedaInElenco[];
};

export type LeMieSchede = { lega: string; giornate: GiornataDiSchede[] };

export type Calciatore = {
  id: number;
  nome: string;
  cognome: string;
  ruolo: Ruolo;
  schierato: boolean;
};

export type Rosa = { id: number; nome: string; calciatori: Calciatore[] };

export type Scheda = {
  id: string;
  idLega: string;
  numeroGiornata: number;
  dataOra: string;
  inizioGiornata: string;
  chiusa: boolean;
  salvataAlmenoUnaVolta: boolean;
  golCasa: number | null;
  golOspite: number | null;
  bonusGol: number;
  squadraCasa: Rosa;
  squadraOspite: Rosa;
};

export type RispostaSalvataggio =
  | { esito: 'salvata' }
  | { esito: 'chiusa'; salvataAlmenoUnaVolta: boolean };

type RispostaElenco = {
  lega: string;
  giornate: {
    numero: number;
    inizio: string;
    pubblicata?: boolean;
    schede: {
      id: string;
      squadra_casa: string;
      squadra_ospite: string;
      data_ora: string;
      stato: StatoScheda;
      gol_casa: number | null;
      gol_ospite: number | null;
      punteggio?: number | null;
    }[];
  }[];
};

type RispostaScheda = {
  id: string;
  lega_id: string;
  numero_giornata: number;
  data_ora: string;
  inizio_giornata: string;
  chiusa: boolean;
  salvata_almeno_una_volta: boolean;
  gol_casa: number | null;
  gol_ospite: number | null;
  bonus_gol: number;
  squadra_casa: Rosa;
  squadra_ospite: Rosa;
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function leggiMieSchede(idLega: string): Promise<LeMieSchede> {
  const { data, error } = await client().rpc('mie_schede', { p_lega_id: idLega });

  if (error) throw error;

  const risposta = data as RispostaElenco;
  return {
    lega: risposta.lega,
    giornate: risposta.giornate.map((giornata) => ({
      numero: giornata.numero,
      inizio: giornata.inizio,
      pubblicata: giornata.pubblicata ?? false,
      schede: giornata.schede.map((scheda) => ({
        id: scheda.id,
        squadraCasa: scheda.squadra_casa,
        squadraOspite: scheda.squadra_ospite,
        dataOra: scheda.data_ora,
        stato: scheda.stato,
        golCasa: scheda.gol_casa,
        golOspite: scheda.gol_ospite,
        ...(giornata.pubblicata ? { punteggio: scheda.punteggio ?? 0 } : {}),
      })),
    })),
  };
}

export async function leggiScheda(idScheda: string): Promise<Scheda> {
  const { data, error } = await client().rpc('dettaglio_scheda', { p_scheda_id: idScheda });

  if (error) throw error;

  const risposta = data as RispostaScheda;
  return {
    id: risposta.id,
    idLega: risposta.lega_id,
    numeroGiornata: risposta.numero_giornata,
    dataOra: risposta.data_ora,
    inizioGiornata: risposta.inizio_giornata,
    chiusa: risposta.chiusa,
    salvataAlmenoUnaVolta: risposta.salvata_almeno_una_volta,
    golCasa: risposta.gol_casa,
    golOspite: risposta.gol_ospite,
    bonusGol: risposta.bonus_gol,
    squadraCasa: risposta.squadra_casa,
    squadraOspite: risposta.squadra_ospite,
  };
}

export async function salvaScheda(
  idScheda: string,
  golCasa: number,
  golOspite: number,
  calciatori: number[],
): Promise<RispostaSalvataggio> {
  const { data, error } = await client().rpc('salva_scheda', {
    p_scheda_id: idScheda,
    p_gol_casa: golCasa,
    p_gol_ospite: golOspite,
    p_calciatori: calciatori,
  });

  if (error) throw error;

  const risposta = data as { esito: 'salvata' | 'chiusa'; salvata_almeno_una_volta?: boolean };
  return risposta.esito === 'chiusa'
    ? { esito: 'chiusa', salvataAlmenoUnaVolta: risposta.salvata_almeno_una_volta === true }
    : { esito: 'salvata' };
}
