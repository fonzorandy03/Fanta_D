import type { TipoAccount } from '@/account/dao/accessoDao';

export type UtenteRegistrato = {
  id: string;
  nomeUtente: string;
  tipoAccount: TipoAccount;
  dataRegistrazione: string;
};

export const UTENTI_PER_PAGINA = 40;

export async function leggiUtenti(pagina: number): Promise<{ utenti: UtenteRegistrato[]; altre: boolean }> {
  const { supabase } = await import('@/lib/supabase');
  const inizio = pagina * UTENTI_PER_PAGINA;
  const { data, error } = await supabase.from('utente')
    .select('id,nome_utente,tipo_account,data_registrazione')
    .order('data_registrazione', { ascending: false })
    .order('id', { ascending: false })
    .range(inizio, inizio + UTENTI_PER_PAGINA);

  if (error) throw error;

  return {
    utenti: data.slice(0, UTENTI_PER_PAGINA).map((riga) => ({
      id: riga.id,
      nomeUtente: riga.nome_utente,
      tipoAccount: riga.tipo_account,
      dataRegistrazione: riga.data_registrazione,
    })),
    altre: data.length > UTENTI_PER_PAGINA,
  };
}
