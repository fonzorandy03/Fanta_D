// Chiamate dall'app all'Edge Function "leghe" per la risposta a un invito (UC-FD-05).
// I tipi ricalcano quelli di supabase/functions/leghe: l'app non può importare il codice Deno.
import { FunctionsHttpError } from '@supabase/supabase-js';

export type DettagliInvito = {
  nome_lega: string;
  presidente: string;
  girone: string;
  bonus_gol: number;
  malus_ammonizione: number;
  bonus_pronostico_esatto: number;
  partecipanti: number;
};

export type Fallimento = 'non_valido' | 'non_autenticato' | 'errore';

export type EsitoLettura = { ok: true; invito: DettagliInvito } | { ok: false; motivo: Fallimento };

export type EsitoRisposta = { ok: true } | { ok: false; motivo: Fallimento };

/** UC-FD-05 6.a1, stesso testo dell'Edge Function. */
export const MESSAGGIO_INVITO_NON_VALIDO = 'Invito non valido o scaduto';

export const MESSAGGIO_ERRORE_TECNICO = 'Operazione non riuscita. Riprova più tardi.';

type Azione = 'leggi' | 'accetta' | 'rifiuta';

async function chiama<T>(
  azione: Azione,
  idInvito: string,
): Promise<{ ok: true; dati: T } | { ok: false; motivo: Fallimento }> {
  try {
    // La configurazione di Supabase serve solo al momento della chiamata.
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase.functions.invoke<T>('leghe/invito', {
      body: { azione, idInvito },
    });
    if (!error && data) return { ok: true, dati: data };
    if (error instanceof FunctionsHttpError) {
      if (error.context.status === 401) return { ok: false, motivo: 'non_autenticato' };
      if (error.context.status === 404) {
        // un 404 senza il corpo previsto (per esempio funzione non pubblicata) è un errore tecnico
        const corpo = await error.context.json().catch(() => null);
        if (corpo?.messaggio === MESSAGGIO_INVITO_NON_VALIDO) {
          return { ok: false, motivo: 'non_valido' };
        }
      }
    }
  } catch {
    // rete assente o configurazione mancante
  }
  return { ok: false, motivo: 'errore' };
}

/** UC-FD-05 passi 5-6. */
export async function leggiInvito(idInvito: string): Promise<EsitoLettura> {
  const esito = await chiama<{ invito: DettagliInvito }>('leggi', idInvito);
  return esito.ok ? { ok: true, invito: esito.dati.invito } : esito;
}

/** UC-FD-05 passi 7-8 (accetta) e 7.a (rifiuta). */
export async function rispondiInvito(idInvito: string, accetta: boolean): Promise<EsitoRisposta> {
  const esito = await chiama<{ stato: string }>(accetta ? 'accetta' : 'rifiuta', idInvito);
  return esito.ok ? { ok: true } : esito;
}
