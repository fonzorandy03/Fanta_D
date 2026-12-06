// Squadra del cuore dell'utente autenticato (UC-FD-04, card US_FD_31).
// La RLS di utente lascia leggere e modificare solo il proprio profilo; la
// chiave esterna su squadra rifiuta una squadra che non esiste.
import type { Squadra } from '@/account/validazione/squadraCuore';

// Si usa require perché Jest non esegue import(), come in legaDao e schedaDao.
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

async function caricaUtente() {
  const supabase = client();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error('Utente non autenticato');
  return { supabase, id: user.id };
}

export async function leggiSquadre(): Promise<Squadra[]> {
  const { data, error } = await client().from('squadra').select('id,nome').order('nome');
  if (error) throw error;
  return data ?? [];
}

export async function leggiSquadraCuore(): Promise<number | undefined> {
  const { supabase, id } = await caricaUtente();
  const { data, error } = await supabase.from('utente')
    .select('squadra_cuore_id').eq('id', id).single();
  if (error) throw error;
  return data.squadra_cuore_id ?? undefined;
}

export async function salvaSquadraCuore(squadraId: number): Promise<void> {
  const { supabase, id } = await caricaUtente();
  // con .single() un aggiornamento che non tocca nessuna riga è un errore
  const { error } = await supabase.from('utente').update({ squadra_cuore_id: squadraId })
    .eq('id', id).select('id').single();
  if (error) throw error;
}
