// Lettura del dettaglio del punteggio di una scheda (FD-RF-08).
export type CalciatoreConPunti = {
  id: number;
  nome: string;
  cognome: string;
  squadra: string;
  // true per la squadra di casa: i suoi calciatori vengono prima
  casa: boolean;
  gol: number;
  ammonizioni: number;
  punti: number;
};

export type DettaglioPunteggio = {
  idScheda: string;
  lega: string;
  numeroGiornata: number;
  squadraCasa: string;
  squadraOspite: string;
  golCasa: number;
  golOspite: number;
  compilata: boolean;
  // null se la scheda non è stata compilata
  pronostico: { golCasa: number; golOspite: number } | null;
  puntiPronostico: number;
  calciatori: CalciatoreConPunti[];
  totale: number;
  regolamento: { bonusGol: number; malusAmmonizione: number; bonusPronosticoEsatto: number };
};

type RispostaDettaglio = {
  scheda_id: string;
  lega: string;
  numero_giornata: number;
  squadra_casa: string;
  squadra_ospite: string;
  gol_casa: number;
  gol_ospite: number;
  compilata: boolean;
  gol_casa_pronostico: number | null;
  gol_ospite_pronostico: number | null;
  punti_pronostico: number;
  calciatori: CalciatoreConPunti[];
  totale: number;
  regolamento: { bonus_gol: number; malus_ammonizione: number; bonus_pronostico_esatto: number };
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function leggiDettaglioPunteggio(idScheda: string): Promise<DettaglioPunteggio> {
  const { data, error } = await client().rpc('dettaglio_punteggio_scheda', { p_scheda_id: idScheda });

  if (error) throw error;

  const risposta = data as RispostaDettaglio;
  return {
    idScheda: risposta.scheda_id,
    lega: risposta.lega,
    numeroGiornata: risposta.numero_giornata,
    squadraCasa: risposta.squadra_casa,
    squadraOspite: risposta.squadra_ospite,
    golCasa: risposta.gol_casa,
    golOspite: risposta.gol_ospite,
    compilata: risposta.compilata,
    pronostico:
      risposta.gol_casa_pronostico === null || risposta.gol_ospite_pronostico === null
        ? null
        : { golCasa: risposta.gol_casa_pronostico, golOspite: risposta.gol_ospite_pronostico },
    puntiPronostico: risposta.punti_pronostico,
    calciatori: risposta.calciatori,
    totale: risposta.totale,
    regolamento: {
      bonusGol: risposta.regolamento.bonus_gol,
      malusAmmonizione: risposta.regolamento.malus_ammonizione,
      bonusPronosticoEsatto: risposta.regolamento.bonus_pronostico_esatto,
    },
  };
}
