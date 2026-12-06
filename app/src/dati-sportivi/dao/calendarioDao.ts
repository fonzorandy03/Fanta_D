// Partite in casa di una squadra (FD-RF-09, mockup FD-MU-6 e FD-MU-20).
// partita e squadra sono leggibili da tutti gli utenti autenticati: nessuna
// funzione nel database, bastano due letture. Il DAO riceve l'id della squadra;
// quale sia la squadra del cuore dell'utente lo sa chi lo chiama.
import type { PartitaInCasa } from '@/dati-sportivi/validazione/calendario';

// Si usa require perché Jest non esegue import(), come in squadraCuoreDao.
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

type RigaPartita = {
  id: number;
  numero_giornata: number;
  data_ora: string;
  ospite: { nome: string } | { nome: string }[] | null;
};

const COLONNE = 'id, numero_giornata, data_ora, ospite:squadra!partita_squadra_ospite_id_fkey(nome)';

function perUtente(righe: RigaPartita[] | null): PartitaInCasa[] {
  return (righe ?? []).map((riga) => {
    const ospite = Array.isArray(riga.ospite) ? riga.ospite[0] : riga.ospite;
    return {
      id: riga.id,
      numeroGiornata: riga.numero_giornata,
      dataOra: riga.data_ora,
      avversaria: ospite?.nome ?? '',
    };
  });
}

/** Partite in casa dal primo istante `da` (compreso) a `a` (escluso), per data. */
export async function leggiPartiteInCasa(squadraId: number, da: Date, a: Date): Promise<PartitaInCasa[]> {
  const { data, error } = await client()
    .from('partita')
    .select(COLONNE)
    .eq('squadra_casa_id', squadraId)
    .gte('data_ora', da.toISOString())
    .lt('data_ora', a.toISOString())
    .order('data_ora');
  if (error) throw error;
  return perUtente(data as RigaPartita[] | null);
}

/** Le prossime partite in casa, da `da` (compreso) in poi, per data. */
export async function leggiProssimePartiteInCasa(
  squadraId: number,
  da: Date,
  limite: number,
): Promise<PartitaInCasa[]> {
  const { data, error } = await client()
    .from('partita')
    .select(COLONNE)
    .eq('squadra_casa_id', squadraId)
    .gte('data_ora', da.toISOString())
    .order('data_ora')
    .limit(limite);
  if (error) throw error;
  return perUtente(data as RigaPartita[] | null);
}
