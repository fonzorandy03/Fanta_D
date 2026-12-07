export type InvitoInviato = {
  id: string;
  email: string;
  stato: string;
};

// Codici di errore di invia_invito_email (migrazione invio_invito_da_database).
const codiciInvio = new Map([
  ['P2020', 'email_non_valida'],
  ['P2021', 'presidente_richiesto'],
  ['P2022', 'destinatario_assente'],
  ['P2023', 'invito_duplicato'],
  ['42501', 'sessione_richiesta'],
]);

export async function inviaInvitoEmail(idLega: string, email: string): Promise<string> {
  // require e non import(): Jest non esegue import(), come negli altri DAO
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { supabase } = require('@/lib/supabase') as typeof import('@/lib/supabase');
  const { data, error } = await supabase.rpc('invia_invito_email', { p_lega_id: idLega, p_email: email });
  if (error) throw new Error(codiciInvio.get(error.code ?? '') ?? 'invio_fallito');

  const esito = data as { id_invito?: string; codice?: string } | null;
  if (!esito?.id_invito) throw new Error(esito?.codice ?? 'invio_fallito');
  return esito.id_invito;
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

export type RichiestaPartecipazione = { id: string; nomeUtente: string };

export async function leggiRichiesteLega(idLega: string): Promise<RichiestaPartecipazione[]> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('elenca_richieste_lega', { p_lega_id: idLega });
  if (error) throw new Error(error.code === '42501' ? 'presidente_richiesto' : error.message);
  if (!Array.isArray(data)) throw new Error('risposta_richieste_non_valida');
  return data.map(({ id, nome_utente }: { id: string; nome_utente: string }) => ({ id, nomeUtente: nome_utente }));
}

/** Dettagli della lega mostrati all'invitato (mockup FD-MU-10). */
export type DettagliInvito = {
  nomeLega: string;
  presidente: string;
  girone: string;
  partecipanti: number;
};

export type StatoRisposta = 'in_attesa_approvazione' | 'rifiutato';

type ErroreRpc = { code?: string; message?: string };

// leggi_invito e rispondi_invito non sono eseguibili da anon (42501) e
// rifiutano una chiamata senza utente con "Utente non autenticato".
function erroreInvito(error: ErroreRpc): Error {
  if (error.code === '42501' || error.message === 'Utente non autenticato') {
    return new Error('non_autenticato');
  }
  return new Error(error.message ?? 'invito_non_disponibile');
}

/** UC-FD-05 passo 6 e 6.a1: null se l'invito non è valido o è scaduto. */
export async function leggiInvito(idInvito: string): Promise<DettagliInvito | null> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('leggi_invito', { p_invito_id: idInvito });
  if (error) throw erroreInvito(error);
  if (data === null) return null;
  const { nome_lega, presidente, girone, partecipanti } = data as {
    nome_lega: string;
    presidente: string;
    girone: string;
    partecipanti: number;
  };
  return { nomeLega: nome_lega, presidente, girone, partecipanti };
}

/** UC-FD-05 passi 7-8 e 7.a: nuovo stato, oppure null se l'invito non è valido. */
export async function rispondiInvito(idInvito: string, accetta: boolean): Promise<StatoRisposta | null> {
  const { supabase } = await import('@/lib/supabase');
  const { data, error } = await supabase.rpc('rispondi_invito', {
    p_invito_id: idInvito,
    p_accetta: accetta,
  });
  if (error) throw erroreInvito(error);
  if (data === null) return null;
  if (data !== 'in_attesa_approvazione' && data !== 'rifiutato') throw new Error('risposta_invito_non_valida');
  return data;
}

export async function decidiRichiestaLega(idInvito: string, accetta: boolean): Promise<void> {
  const { supabase } = await import('@/lib/supabase');
  const { error } = await supabase.rpc('decidi_richiesta_lega', {
    p_invito_id: idInvito,
    p_accetta: accetta,
  });
  if (error) {
    if (error.code === '42501') throw new Error('presidente_richiesto');
    if (error.code === 'P2025') throw new Error('richiesta_non_disponibile');
    throw error;
  }
}
