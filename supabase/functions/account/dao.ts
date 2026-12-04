// AccountDAO (SDD, Gestione Account): unico punto dell'Edge Function che legge e scrive il database.
// Riceve un client Supabase che agisce come l'utente chiamante, così le regole RLS valgono anche qui.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

/** Squadra di Serie D (SDD §4, tabella squadra). */
export type Squadra = {
  id: number;
  nome: string;
  citta: string;
  idGirone: number;
};

type RigaSquadra = { id: number; nome: string; citta: string; id_girone: number };

export class AccountDAO {
  constructor(private readonly supabase: SupabaseClient) {}

  /** Elenco delle squadre di Serie D, in ordine alfabetico (UC-FD-04 passo 2). */
  async getElenco(): Promise<Squadra[]> {
    const { data, error } = await this.supabase
      .from('squadra')
      .select('id, nome, citta, id_girone')
      .order('nome');
    if (error) throw error;
    return ((data ?? []) as RigaSquadra[]).map((riga) => ({
      id: riga.id,
      nome: riga.nome,
      citta: riga.citta,
      idGirone: riga.id_girone,
    }));
  }

  /** Squadra del cuore salvata dall'utente, o null se non ne ha ancora una (UC-FD-04 passo 1.b2). */
  async getSquadraDelCuore(utenteId: string): Promise<number | null> {
    const { data, error } = await this.supabase
      .from('utente')
      .select('id_squadra_cuore')
      .eq('id', utenteId)
      .maybeSingle();
    if (error) throw error;
    return (data as { id_squadra_cuore: number | null } | null)?.id_squadra_cuore ?? null;
  }

  /** Sovrascrive la squadra del cuore dell'utente (UC-FD-04 passi 5 e 1.b4). */
  async setSquadraDelCuore(utenteId: string, idSquadra: number): Promise<void> {
    const { data, error } = await this.supabase
      .from('utente')
      .update({ id_squadra_cuore: idSquadra })
      .eq('id', utenteId)
      .select('id');
    if (error) throw error;
    // Se la RLS blocca l'aggiornamento non arriva un errore ma zero righe: va trattato come un fallimento.
    if (!data || data.length === 0) {
      throw new Error('Nessuna riga di utente aggiornata');
    }
  }
}
