export type Conversazione = { id: string; nomeUtente: string; dataAggiornamento: string };
export type Messaggio = { id: number; autoreId: string; testo: string; dataInvio: string };

type RigaConversazione = { id: string; nome_utente: string; data_aggiornamento: string };
type RigaMessaggio = { id: number; autore_id: string; testo: string; data_invio: string };

const PAGINA = 30;
const campiMessaggio = 'id,autore_id,testo,data_invio';
let numeroCanale = 0;

const conversazione = (riga: RigaConversazione): Conversazione => ({
  id: riga.id, nomeUtente: riga.nome_utente, dataAggiornamento: riga.data_aggiornamento,
});
const messaggio = (riga: RigaMessaggio): Messaggio => ({
  id: riga.id, autoreId: riga.autore_id, testo: riga.testo, dataInvio: riga.data_invio,
});

export async function apriConversazione(nomeUtente: string): Promise<string> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('apri_conversazione', { p_nome_utente: nomeUtente });
  if (error) throw new Error(error.message);
  return data;
}

export async function elencoConversazioni(pagina: number) {
  const { supabase } = await import('@/lib/supabase');
  const inizio = pagina * PAGINA;
  const { data, error } = await supabase.rpc('elenca_conversazioni')
    .order('data_aggiornamento', { ascending: false }).order('id')
    .range(inizio, inizio + PAGINA);
  if (error) throw error;
  return { conversazioni: (data as RigaConversazione[]).slice(0, PAGINA).map(conversazione), altre: data.length > PAGINA };
}

export async function leggiConversazione(id: string): Promise<Conversazione | null> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('elenca_conversazioni', { p_id: id }).maybeSingle<RigaConversazione>();
  if (error) throw error;
  return data ? conversazione(data) : null;
}

export async function leggiMessaggi(id: string, primaDi?: number) {
  const { supabase } = await import('@/lib/supabase');
  let query = supabase.from('messaggio').select(campiMessaggio).eq('conversazione_id', id)
    .order('id', { ascending: false }).limit(PAGINA + 1);
  if (primaDi !== undefined) query = query.lt('id', primaDi);
  const { data, error } = await query;
  if (error) throw error;
  return { messaggi: (data as RigaMessaggio[]).slice(0, PAGINA).map(messaggio), altri: data.length > PAGINA };
}

export async function inviaMessaggio(id: string, testo: string, chiave: string): Promise<Messaggio> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('invia_messaggio', {
    p_id: id, p_testo: testo, p_chiave: chiave,
  }).single<RigaMessaggio>();
  if (error) throw error;
  return messaggio(data);
}

export async function osservaMessaggi(
  id: string,
  ricevi: (nuovo: Messaggio) => void,
  connessione: (attiva: boolean) => void,
): Promise<() => void> {
  const { supabase } = await import('@/lib/supabase');
  const canale = supabase.channel('chat-' + id + '-' + ++numeroCanale)
    .on<RigaMessaggio>('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'messaggio', filter: 'conversazione_id=eq.' + id,
    }, ({ new: riga }) => ricevi(messaggio(riga)))
    .subscribe((stato) => connessione(stato === 'SUBSCRIBED'));
  return () => { void supabase.removeChannel(canale); };
}
