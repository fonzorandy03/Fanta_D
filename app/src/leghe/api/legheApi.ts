// Chiamata dall'app all'Edge Function "leghe" per le leghe dell'utente (FD-RF-25).
// Il tipo ricalca quello di supabase/functions/leghe: l'app non può importare il codice Deno.

export type LegaPartecipata = {
  id: string;
  nome: string;
  girone: string;
  partecipanti: number;
  presidente: boolean;
};

export type EsitoLeghe =
  | { ok: true; leghe: LegaPartecipata[] }
  | { ok: false; motivo: 'non_autenticato' | 'errore' };

export const MESSAGGIO_ERRORE_TECNICO = 'Operazione non riuscita. Riprova più tardi.';

/** Senza una sessione l'Edge Function non viene chiamata. */
export async function leggiMieLeghe(): Promise<EsitoLeghe> {
  try {
    // La configurazione di Supabase serve solo al momento della chiamata.
    const { supabase } = await import('@/lib/supabase');
    const sessione = await supabase.auth.getSession();
    // un errore nel leggere la sessione (per esempio rete assente) non significa "senza accesso"
    if (sessione.error) return { ok: false, motivo: 'errore' };
    if (!sessione.data.session) return { ok: false, motivo: 'non_autenticato' };

    const { data, error } = await supabase.functions.invoke<{ leghe: LegaPartecipata[] }>(
      'leghe/mie',
    );
    if (!error && Array.isArray(data?.leghe)) return { ok: true, leghe: data.leghe };
  } catch {
    // rete assente o configurazione mancante
  }
  return { ok: false, motivo: 'errore' };
}
