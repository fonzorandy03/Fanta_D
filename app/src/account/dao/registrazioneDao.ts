import type { DatiRegistrazione } from '@/account/validazione/registrazione';

export async function creaAccount(
  { nomeUtente, email, password }: DatiRegistrazione,
  caricaClient: () => Promise<typeof import('@/lib/supabase')> = () => import('@/lib/supabase'),
) {
  // Il client richiede la configurazione Supabase soltanto al momento dell'invio.
  const { supabase } = await caricaClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nome_utente: nomeUtente } },
  });

  if (error) {
    // GoTrue non espone il vincolo che ha causato questo errore del trigger.
    if (error.status === 500 && error.message === 'Database error saving new user') {
      const verifica = await supabase.rpc('nome_utente_in_uso', { p_nome_utente: nomeUtente })
        .then((risultato) => risultato, () => undefined);
      if (verifica?.error === null && verifica.data === true) {
        throw Object.assign(new Error('Nome utente già in uso'), { code: 'nome_utente_in_uso' });
      }
    }
    throw error;
  }

  return data;
}
