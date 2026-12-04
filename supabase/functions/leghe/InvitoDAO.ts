// DAO dell'invito (UC-FD-05): usa il token dell'utente e la chiave pubblica,
// quindi il database agisce per conto del destinatario autenticato.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

/** Dettagli della lega mostrati all'invitato (mockup FD-MU-10). */
export type DettagliInvito = {
  nome_lega: string;
  presidente: string;
  girone: string;
  bonus_gol: number;
  malus_ammonizione: number;
  bonus_pronostico_esatto: number;
  partecipanti: number;
};

export type StatoRisposta = 'in_attesa_approvazione' | 'rifiutato';

// Stessa lettura della chiave di LegaDAO, che non la esporta.
function chiavePubblica(): string {
  const chiavi = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  const chiave = chiavi ? JSON.parse(chiavi).default : Deno.env.get('SUPABASE_ANON_KEY');
  if (!chiave) throw new Error('Chiave pubblica di Supabase non configurata');
  return chiave;
}

export class InvitoDAO {
  private readonly client: SupabaseClient;
  private readonly token: string;

  constructor(token: string) {
    this.token = token;
    this.client = createClient(Deno.env.get('SUPABASE_URL')!, chiavePubblica(), {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async utenteAutenticato(): Promise<boolean> {
    const { data, error } = await this.client.auth.getUser(this.token);
    return !error && data.user !== null;
  }

  /** Dettagli dell'invito, oppure null se non è valido (UC-FD-05 passo 6 e 6.a1). */
  async leggiInvito(idInvito: string): Promise<DettagliInvito | null> {
    const { data, error } = await this.client.rpc('leggi_invito', { p_invito_id: idInvito });
    if (error) throw error;
    return (data as DettagliInvito | null) ?? null;
  }

  /** Nuovo stato dell'invito, oppure null se non è valido (UC-FD-05 passi 7-8 e 7.a). */
  async rispondiInvito(idInvito: string, accetta: boolean): Promise<StatoRisposta | null> {
    const { data, error } = await this.client.rpc('rispondi_invito', {
      p_invito_id: idInvito,
      p_accetta: accetta,
    });
    if (error) throw error;
    return (data as StatoRisposta | null) ?? null;
  }
}
