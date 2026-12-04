// DAO della lega: usa il token dell'utente e la chiave pubblica,
// quindi valgono le regole di accesso del database (RLS).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export function chiavePubblica(): string {
  const chiavi = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  const chiave = chiavi ? JSON.parse(chiavi).default : Deno.env.get('SUPABASE_ANON_KEY');
  if (!chiave) throw new Error('Chiave pubblica di Supabase non configurata');
  return chiave;
}

export class LegaDAO {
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

  /** Salva lega, regolamento predefinito e Presidente con la funzione crea_lega. */
  async creaLega(nome: string, gironeId: number): Promise<string> {
    const { data, error } = await this.client.rpc('crea_lega', {
      p_nome: nome,
      p_girone_id: gironeId,
    });
    if (error) throw error;
    return data as string;
  }
}
