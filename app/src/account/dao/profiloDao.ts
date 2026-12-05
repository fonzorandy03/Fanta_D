export type Profilo = {
  id: string;
  nomeUtente: string;
  email: string;
  emailInAttesa?: string;
};

async function caricaAccount(idAtteso?: string) {
  const { supabase } = await import('@/lib/supabase');
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user?.email || (idAtteso && user.id !== idAtteso)) {
    throw new Error('Account con email non disponibile');
  }
  return { supabase, utente: user, email: user.email };
}

export async function leggiProfilo(idAtteso?: string): Promise<Profilo> {
  const { supabase, utente, email } = await caricaAccount(idAtteso);
  const { data, error } = await supabase.from('utente')
    .select('nome_utente').eq('id', utente.id).single();
  if (error) throw error;
  return { id: utente.id, nomeUtente: data.nome_utente, email, emailInAttesa: utente.new_email };
}

export async function aggiornaNomeUtente(id: string, nomeUtente: string): Promise<void> {
  const { supabase, utente } = await caricaAccount(id);
  const { error } = await supabase.from('utente').update({ nome_utente: nomeUtente })
    .eq('id', utente.id).select('id').single();
  if (error) throw error;
}

export async function aggiornaCredenziali(id: string, dati: { email?: string; password?: string }) {
  const { supabase, utente } = await caricaAccount(id);
  const { data: { user }, error } = await supabase.auth.updateUser(dati);
  if (error) throw error;
  if (!user?.email || user.id !== utente.id) throw new Error('Account aggiornato non disponibile');
  return {
    email: user.email,
    emailInAttesa: user.new_email || (dati.email !== user.email ? dati.email : undefined),
  };
}
