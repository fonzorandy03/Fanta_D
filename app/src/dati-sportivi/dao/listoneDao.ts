// Aggiornamento del listone dei calciatori (US_FD_28, FD-RF-28): la funzione
// aggiorna_listone del database aggiunge i calciatori nuovi e aggiorna ruolo
// e squadra di quelli già presenti, tutto o niente. Solo l'Amministratore.
import type { RigaListone } from '@/dati-sportivi/validazione/listone';

export type RiepilogoListone = {
  aggiunti: number;
  aggiornati: number;
  invariati: number;
};

// La configurazione è necessaria solo quando si chiama il server, per questo
// il client si carica qui. Si usa require perché Jest non esegue import().
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

export async function aggiornaListone(righe: RigaListone[]): Promise<RiepilogoListone> {
  const { data, error } = await client().rpc('aggiorna_listone', { p_calciatori: righe });

  if (error) throw error;

  const riepilogo = data as RiepilogoListone;
  return {
    aggiunti: riepilogo.aggiunti,
    aggiornati: riepilogo.aggiornati,
    invariati: riepilogo.invariati,
  };
}
