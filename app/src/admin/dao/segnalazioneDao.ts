export type StatoSegnalazione = 'aperta' | 'in_lavorazione' | 'risolta';

export type Segnalazione = {
  id: string;
  descrizione: string;
  dataInvio: string;
  stato: StatoSegnalazione;
};

const PER_PAGINA = 20;

export async function inserisciSegnalazione(descrizione: string) {
  const { supabase } = await import('@/lib/supabase');
  const { data: { user }, error: erroreSessione } = await supabase.auth.getUser();
  if (erroreSessione || !user) throw new Error('sessione_richiesta');

  const { error } = await supabase.from('segnalazione').insert({ utente_id: user.id, descrizione });
  if (error) throw error;
}

export async function leggiSegnalazioni(pagina: number): Promise<{ segnalazioni: Segnalazione[]; altre: boolean }> {
  const { supabase } = await import('@/lib/supabase');
  const inizio = pagina * PER_PAGINA;
  const { data, error } = await supabase.from('segnalazione')
    .select('id,descrizione,data_invio,stato')
    .order('data_invio', { ascending: false })
    .order('id', { ascending: false })
    .range(inizio, inizio + PER_PAGINA);
  if (error) throw error;

  return {
    segnalazioni: data.slice(0, PER_PAGINA).map((riga) => ({
      id: riga.id,
      descrizione: riga.descrizione,
      dataInvio: riga.data_invio,
      stato: riga.stato,
    })),
    altre: data.length > PER_PAGINA,
  };
}

export async function salvaStatoSegnalazione(
  idSegnalazione: string,
  stato: Exclude<StatoSegnalazione, 'aperta'>,
  statoAttuale: StatoSegnalazione,
): Promise<boolean> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.from('segnalazione').update({ stato })
    .eq('id', idSegnalazione).eq('stato', statoAttuale).select('id').maybeSingle();
  if (error) throw error;
  return data !== null;
}
