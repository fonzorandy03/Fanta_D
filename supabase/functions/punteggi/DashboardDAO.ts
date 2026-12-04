// DAO della dashboard: usa il token dell'utente e la chiave pubblica,
// quindi valgono le regole di accesso del database (RLS).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

function chiavePubblica(): string {
  const chiavi = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  const chiave = chiavi ? JSON.parse(chiavi).default : Deno.env.get('SUPABASE_ANON_KEY');
  if (!chiave) throw new Error('Chiave pubblica di Supabase non configurata');
  return chiave;
}

export type RigaPartecipazione = {
  id: string;
  lega: { id: string; nome: string; girone: { nome: string } };
};

/** Riga della vista classifica_di_lega (ClassificaDiLega). */
export type RigaClassifica = {
  lega_id: string;
  posizione: number;
  punteggio_totale: number;
};

export type RigaGiornata = { id: string; numero: number };

export type RigaScheda = { giornata_id: string; partita_id: number; punteggio: number | null };

/** Partita di una scheda, con le squadre e il risultato reale. */
export type RigaRisultato = {
  id: number;
  gol_casa: number | null;
  gol_ospite: number | null;
  casa: { nome: string };
  ospite: { nome: string };
};

export type RigaSquadra = { id: number; nome: string };

export type RigaProfilo = { nome_utente: string; squadra: RigaSquadra | null };

export type RigaPartita = {
  numero_giornata: number;
  data_ora: string;
  ospite: { nome: string };
};

export class DashboardDAO {
  private readonly client: SupabaseClient;
  private readonly token: string;

  constructor(token: string) {
    this.token = token;
    this.client = createClient(Deno.env.get('SUPABASE_URL')!, chiavePubblica(), {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  /** Id dell'utente del token, oppure null se il token non è valido. */
  async idUtenteAutenticato(): Promise<string | null> {
    const { data, error } = await this.client.auth.getUser(this.token);
    return error ? null : data.user?.id ?? null;
  }

  /**
   * Partecipazioni dell'utente, dalla più recente. Il filtro su utente_id serve:
   * la RLS fa leggere anche le partecipazioni degli altri membri delle sue leghe.
   */
  async partecipazioniUtente(utenteId: string): Promise<RigaPartecipazione[]> {
    const { data, error } = await this.client
      .from('partecipazione')
      .select('id, lega(id, nome, girone(nome))')
      .eq('utente_id', utenteId)
      .order('data_adesione', { ascending: false });
    if (error) throw error;
    return data as unknown as RigaPartecipazione[];
  }

  /** Posizione e punti dell'utente nella classifica di ciascuna sua lega. */
  async classificheUtente(utenteId: string): Promise<RigaClassifica[]> {
    const { data, error } = await this.client
      .from('classifica_di_lega')
      .select('lega_id, posizione, punteggio_totale')
      .eq('utente_id', utenteId);
    if (error) throw error;
    return data as RigaClassifica[];
  }

  /** Giornate della lega con i punteggi pubblicati (stato "conclusa"), dalla più recente. */
  async giornatePubblicate(legaId: string): Promise<RigaGiornata[]> {
    const { data, error } = await this.client
      .from('giornata_di_lega')
      .select('id, numero')
      .eq('lega_id', legaId)
      .eq('stato', 'conclusa')
      .order('numero', { ascending: false });
    if (error) throw error;
    return data as RigaGiornata[];
  }

  /**
   * Schede della partecipazione nelle giornate indicate. Vanno passate solo giornate
   * pubblicate: la RLS fa leggere al proprietario anche i punteggi non ancora pubblicati.
   */
  async punteggiPubblicati(partecipazioneId: string, giornateId: string[]): Promise<RigaScheda[]> {
    const { data, error } = await this.client
      .from('scheda_di_giornata')
      .select('giornata_id, partita_id, punteggio')
      .eq('partecipazione_id', partecipazioneId)
      .in('giornata_id', giornateId);
    if (error) throw error;
    return data as RigaScheda[];
  }

  /** Partite indicate, in ordine di data, con le squadre e il risultato reale. */
  async partiteConRisultato(partiteId: number[]): Promise<RigaRisultato[]> {
    const { data, error } = await this.client
      .from('partita')
      .select(
        'id, gol_casa, gol_ospite, casa:squadra!squadra_casa_id(nome), ospite:squadra!squadra_ospite_id(nome)',
      )
      .in('id', partiteId)
      .order('data_ora')
      .order('id');
    if (error) throw error;
    return data as unknown as RigaRisultato[];
  }

  /** Nome utente e squadra del cuore (null se non l'ha scelta) dell'utente. */
  async profiloUtente(utenteId: string): Promise<RigaProfilo> {
    const { data, error } = await this.client
      .from('utente')
      .select('nome_utente, squadra(id, nome)')
      .eq('id', utenteId)
      .single();
    if (error) throw error;
    return data as unknown as RigaProfilo;
  }

  /** Prima partita programmata in casa della squadra dopo l'istante indicato. */
  async prossimaPartitaInCasa(squadraId: number, adesso: Date): Promise<RigaPartita | null> {
    const { data, error } = await this.client
      .from('partita')
      .select('numero_giornata, data_ora, ospite:squadra!squadra_ospite_id(nome)')
      .eq('squadra_casa_id', squadraId)
      .eq('stato', 'programmata')
      .gt('data_ora', adesso.toISOString())
      .order('data_ora')
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as unknown as RigaPartita | null;
  }
}
