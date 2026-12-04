// Chiamata dall'app all'Edge Function "punteggi" per la dashboard della Home (FD-RF-33).
// I tipi ricalcano quelli di supabase/functions/punteggi: l'app non può importare il codice Deno.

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
  classifica: { posizione: number; punteggioTotale: number } | null;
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

export type EsitoDashboard =
  | { ok: true; dashboard: DatiDashboard }
  | { ok: false; motivo: 'non_autenticato' | 'errore' };

/** Senza una sessione l'Edge Function non viene chiamata. */
export async function leggiDashboard(): Promise<EsitoDashboard> {
  try {
    // La configurazione di Supabase serve solo al momento della chiamata.
    const { supabase } = await import('@/lib/supabase');
    const sessione = await supabase.auth.getSession();
    // un errore nel leggere la sessione (per esempio rete assente) non significa "senza accesso"
    if (sessione.error) return { ok: false, motivo: 'errore' };
    if (!sessione.data.session) return { ok: false, motivo: 'non_autenticato' };

    const { data, error } = await supabase.functions.invoke<DatiDashboard>('punteggi/dashboard');
    if (!error && data && Array.isArray(data.leghe)) return { ok: true, dashboard: data };
  } catch {
    // rete assente o configurazione mancante
  }
  return { ok: false, motivo: 'errore' };
}
