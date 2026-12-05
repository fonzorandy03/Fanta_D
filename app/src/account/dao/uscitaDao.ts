export async function terminaSessione(): Promise<void> {
  const { supabase } = await import('@/lib/supabase');
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}
