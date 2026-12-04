export async function accediConPassword(email: string, password: string) {
  // La configurazione è necessaria solo quando si prova ad accedere.
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw error;

  return data.session;
}
