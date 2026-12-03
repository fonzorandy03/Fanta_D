import type { DatiRegistrazione } from '@/account/validazione/registrazione';

export async function creaAccount({ nomeUtente, email, password }: DatiRegistrazione) {
  // Il client richiede la configurazione Supabase soltanto al momento dell'invio.
  const { supabase } = await import('@/lib/supabase');

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nome_utente: nomeUtente } },
  });

  if (error) throw error;

  return data;
}
