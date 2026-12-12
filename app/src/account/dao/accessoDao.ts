export async function accediConPassword(email: string, password: string) {
  // La configurazione è necessaria solo quando si prova ad accedere.
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw error;

  return data.session;
}

export type TipoAccount = 'standard' | 'amministratore';

export async function leggiProfiloAccesso(
  idUtente: string,
  caricaClient: () => Promise<typeof import('@/lib/supabase')> = () => import('@/lib/supabase'),
): Promise<{ tipo: TipoAccount; squadraCuoreId: number | null }> {
  const { supabase } = await caricaClient();
  const { data, error } = await supabase.from('utente')
    .select('tipo_account,squadra_cuore_id')
    .eq('id', idUtente)
    .single();

  if (error) throw error;
  if (data.tipo_account !== 'standard' && data.tipo_account !== 'amministratore') {
    throw new Error('Tipo di account non supportato');
  }
  return { tipo: data.tipo_account, squadraCuoreId: data.squadra_cuore_id };
}
