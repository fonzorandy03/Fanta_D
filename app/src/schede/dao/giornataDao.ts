export type Partita = {
  id: number;
  squadraCasa: string;
  squadraOspite: string;
  dataOra: string;
  selezionata: boolean;
};

export type GiornataCorrente = {
  girone: string;
  // null quando il calendario non ha giornate ancora da giocare
  numeroGiornata: number | null;
  partite: Partita[];
};

type RispostaGiornata = {
  girone: string;
  numero_giornata: number | null;
  partite: {
    id: number;
    squadra_casa: string;
    squadra_ospite: string;
    data_ora: string;
    selezionata: boolean;
  }[];
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function leggiGiornataCorrente(idLega: string): Promise<GiornataCorrente> {
  const { data, error } = await client().rpc('partite_giornata_corrente', { p_lega_id: idLega });

  if (error) throw error;

  const risposta = data as RispostaGiornata;
  return {
    girone: risposta.girone,
    numeroGiornata: risposta.numero_giornata,
    partite: risposta.partite.map((partita) => ({
      id: partita.id,
      squadraCasa: partita.squadra_casa,
      squadraOspite: partita.squadra_ospite,
      dataOra: partita.data_ora,
      selezionata: partita.selezionata,
    })),
  };
}

export async function salvaPartiteGiornata(
  idLega: string,
  numeroGiornata: number,
  partite: number[],
): Promise<void> {
  const { error } = await client().rpc('salva_partite_giornata', {
    p_lega_id: idLega,
    p_numero_giornata: numeroGiornata,
    p_partite: partite,
  });

  if (error) throw error;
}
