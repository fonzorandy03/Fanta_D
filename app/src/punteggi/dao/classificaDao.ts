// Lettura della classifica di lega (ClassificaDiLega, FD-RF-07). Il tipo
// RigaClassifica è lo stesso della classifica aggiornata dopo la
// pubblicazione (card US_FD_10).
export type RigaClassifica = {
  posizione: number;
  partecipante: string;
  nomeSquadra: string | null;
  puntiTotali: number;
};

// riga vista da chi consulta: sonoIo segna la riga di chi è collegato
export type RigaConsultata = RigaClassifica & { sonoIo: boolean };

export type ClassificaDiLega = {
  lega: string;
  // null finché nessuna giornata è stata pubblicata
  ultimaGiornata: number | null;
  dataAggiornamento: string | null;
  // il Presidente vede il comando di modifica manuale dei punti (UC-FD-08)
  presidente: boolean;
  righe: RigaConsultata[];
};

type RispostaClassifica = {
  lega: string;
  ultima_giornata: number | null;
  data_aggiornamento: string | null;
  presidente: boolean;
  classifica: {
    posizione: number;
    partecipante: string;
    nome_squadra: string | null;
    punti_totali: number;
    sono_io: boolean;
  }[];
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function leggiClassifica(idLega: string): Promise<ClassificaDiLega> {
  const { data, error } = await client().rpc('classifica_lega', { p_lega_id: idLega });

  if (error) throw error;

  const risposta = data as RispostaClassifica;
  return {
    lega: risposta.lega,
    ultimaGiornata: risposta.ultima_giornata,
    dataAggiornamento: risposta.data_aggiornamento,
    presidente: risposta.presidente,
    righe: risposta.classifica.map((riga) => ({
      posizione: riga.posizione,
      partecipante: riga.partecipante,
      nomeSquadra: riga.nome_squadra,
      puntiTotali: riga.punti_totali,
      sonoIo: riga.sono_io,
    })),
  };
}
