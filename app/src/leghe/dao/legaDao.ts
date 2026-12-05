type LegaRiga = { id: string; nome: string; partecipazione: { ruolo: string }[] };

export async function leggiLegheUtente(idLega?: string) {
  const { supabase } = await import('@/lib/supabase');
  const { data: { session }, error: erroreSessione } = await supabase.auth.getSession();
  if (erroreSessione) throw erroreSessione;
  if (!session) return null;

  const query = supabase.from('lega')
    .select('id,nome,partecipazione!inner(ruolo)')
    .eq('partecipazione.utente_id', session.user.id)
    .order('nome');
  if (idLega) query.eq('id', idLega);

  const { data, error } = await query.overrideTypes<LegaRiga[], { merge: false }>();
  if (error) throw error;
  return data.map(({ id, nome, partecipazione }) => ({
    id,
    nome,
    presidente: partecipazione[0]?.ruolo === 'presidente',
  }));
}
