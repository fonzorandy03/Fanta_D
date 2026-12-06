export async function accediConPassword(email: string, password: string) {
  // La configurazione è necessaria solo quando si prova ad accedere.
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw error;

  return data.session;
}

export type TipoAccount = 'standard' | 'amministratore';

export async function leggiTipoAccount(
  idUtente: string,
  caricaClient: () => Promise<typeof import('@/lib/supabase')> = () => import('@/lib/supabase'),
): Promise<TipoAccount> {
  const { supabase } = await caricaClient();
  const { data, error } = await supabase.from('utente')
    .select('tipo_account')
    .eq('id', idUtente)
    .single();

  if (error) throw error;
  if (data.tipo_account !== 'standard' && data.tipo_account !== 'amministratore') {
    throw new Error('Tipo di account non supportato');
  }
  return data.tipo_account;
}
