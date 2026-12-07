export type Notifica = {
  id: string;
  messaggio: string;
  dataInvio: string;
  letta: boolean;
};

export const NOTIFICHE_PER_PAGINA = 40;

export async function leggiNotifiche(pagina: number): Promise<{ notifiche: Notifica[]; altre: boolean }> {
  const { supabase } = await import('@/lib/supabase');
  const inizio = pagina * NOTIFICHE_PER_PAGINA;
  const { data, error } = await supabase.from('notifica')
    .select('id,messaggio,data_invio,letta')
    .order('data_invio', { ascending: false })
    .order('id', { ascending: false })
    .range(inizio, inizio + NOTIFICHE_PER_PAGINA);
  if (error) throw error;
  return {
    notifiche: data.slice(0, NOTIFICHE_PER_PAGINA).map((riga) => ({
      id: riga.id, messaggio: riga.messaggio, dataInvio: riga.data_invio, letta: riga.letta,
    })),
    altre: data.length > NOTIFICHE_PER_PAGINA,
  };
}

export async function contaNotificheNonLette(): Promise<number> {
  const { supabase } = await import('@/lib/supabase');
  const { count, error } = await supabase.from('notifica')
    .select('id', { count: 'exact', head: true })
    .eq('letta', false);
  if (error) throw error;
  return count ?? 0;
}

export async function aggiornaNotificaLetta(idNotifica: string): Promise<void> {
  const { supabase } = await import('@/lib/supabase');
  const { error } = await supabase.from('notifica')
    .update({ letta: true })
    .eq('id', idNotifica)
    .select('id')
    .single();
  if (error) throw error;
}
