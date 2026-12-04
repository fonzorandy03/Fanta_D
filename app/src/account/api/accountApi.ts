// Chiamate dall'app all'Edge Function "account" (SDD, Gestione Account) per la squadra del cuore (UC-FD-04).
// I tipi ricalcano quelli di supabase/functions/account: l'app non può importare il codice Deno.
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export type Squadra = {
  id: number;
  nome: string;
  citta: string;
  idGirone: number;
};

export type Esito = { ok: true } | { ok: false; errore: string };

/** UC-FD-04 5.a1: stesso testo dell'Edge Function, usato se la richiesta non arriva al server. */
export const MSG_ERRORE_SALVATAGGIO = 'Non è stato possibile salvare la squadra del cuore. Riprova.';

/** Errore di lettura delle squadre (testo da approvare, il RAD non lo specifica). */
export const MSG_ERRORE_CARICAMENTO = 'Non è stato possibile caricare le squadre. Riprova.';

const NOME_FUNZIONE = 'account';

/**
 * UC-FD-04 passo 2 e 1.b2: elenco delle squadre e squadra del cuore attuale (null se non ancora scelta).
 * Lancia un errore se la lettura non riesce: la schermata mostra lo stato di errore con "Riprova".
 */
export async function caricaSquadre(): Promise<{ squadre: Squadra[]; idSquadraCuore: number | null }> {
  const { data, error } = await supabase.functions.invoke<{
    squadre: Squadra[];
    idSquadraCuore: number | null;
  }>(NOME_FUNZIONE, { body: { azione: 'caricaSquadre' } });
  if (error || !data) throw error ?? new Error('Risposta vuota');
  return { squadre: data.squadre, idSquadraCuore: data.idSquadraCuore ?? null };
}

/** UC-FD-04 passi 3–5 e 1.b3–1.b4. Restituisce l'esito con il messaggio da mostrare (4.a1 o 5.a1). */
export async function salva(idSquadra: number | null): Promise<Esito> {
  const { error } = await supabase.functions.invoke(NOME_FUNZIONE, {
    body: { azione: 'salva', idSquadra },
  });
  if (!error) return { ok: true };
  if (error instanceof FunctionsHttpError) {
    // Il server risponde { errore } con il testo del caso d'uso: non si mostra mai il messaggio tecnico.
    try {
      const corpo = (await error.context.json()) as { errore?: unknown };
      if (typeof corpo.errore === 'string' && error.context.status !== 401) {
        return { ok: false, errore: corpo.errore };
      }
    } catch {
      // corpo non leggibile: si ricade sul messaggio generico di 5.a1
    }
  }
  return { ok: false, errore: MSG_ERRORE_SALVATAGGIO };
}
