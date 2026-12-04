export type InvitoInviato = {
  id: string;
  email: string;
  stato: string;
};

export async function inviaInvitoEmail(idLega: string, email: string): Promise<string> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.functions.invoke<{
    idInvito?: string;
    codice?: string;
  }>('leghe', { body: { idLega, email } });

  if (error) {
    const risposta = 'context' in error ? error.context as Response | undefined : undefined;
    const esito = await risposta?.json().catch(() => undefined) as { codice?: string } | undefined;
    throw new Error(esito?.codice ?? 'invio_fallito');
  }
  if (!data?.idInvito) throw new Error(data?.codice ?? 'invio_fallito');
  return data.idInvito;
}

export async function leggiInviti(idLega: string): Promise<InvitoInviato[]> {
  const { supabase } = await import('@/lib/supabase');
  const { data: presidente, error: erroreAccesso } = await supabase.rpc('e_presidente', { p_lega_id: idLega });
  if (erroreAccesso) throw erroreAccesso;
  if (presidente !== true) throw new Error('presidente_richiesto');

  const { data, error } = await supabase.from('invito')
    .select('id,email_destinatario,stato')
    .eq('lega_id', idLega)
    .order('data_invio', { ascending: false });
  if (error) throw error;
  return data.map((riga) => ({ id: riga.id, email: riga.email_destinatario, stato: riga.stato }));
}
