export type PartecipanteLega = {
  id: string;
  utenteId: string;
  nomeUtente: string;
  ruolo: 'presidente' | 'fanta_allenatore';
};

type PartecipazioneRiga = Omit<PartecipanteLega, 'nomeUtente' | 'utenteId'> & {
  utente_id: string;
  nome_utente: string;
};

export async function leggiPartecipantiLega(idLega: string): Promise<PartecipanteLega[]> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('elenca_partecipanti_lega', { p_lega_id: idLega });

  if (error) throw error;
  if (!Array.isArray(data)) throw new Error('elenco_partecipanti_non_valido');
  const righe: PartecipazioneRiga[] = data;
  return righe.map((riga) => ({
    id: riga.id,
    utenteId: riga.utente_id,
    nomeUtente: riga.nome_utente,
    ruolo: riga.ruolo,
  }));
}

export async function verificaRimozionePartecipante(idLega: string, idPartecipazione: string): Promise<boolean> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.from('partecipazione')
    .select('id,ruolo')
    .eq('id', idPartecipazione)
    .eq('lega_id', idLega)
    .maybeSingle();

  if (error) throw error;
  return data !== null && data.ruolo !== 'presidente';
}

export async function eliminaPartecipante(idLega: string, idPartecipazione: string): Promise<void> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.from('partecipazione')
    .delete()
    .eq('id', idPartecipazione)
    .eq('lega_id', idLega)
    .eq('ruolo', 'fanta_allenatore')
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('partecipante_non_rimosso');
}
