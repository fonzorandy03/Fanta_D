import '@/lib/installAuthStorage';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createURL } from 'expo-linking';

let client: SupabaseClient | undefined;
let tokenRecupero: string | undefined;

function clientRecupero() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const chiave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chiave) throw new Error('Configurazione Supabase mancante.');

  client ??= createClient(url, chiave, {
    auth: {
      flowType: 'pkce',
      storageKey: 'fantad-recupero-credenziali',
      storage: typeof localStorage === 'undefined' ? undefined : localStorage,
      persistSession: true,
      detectSessionInUrl: false,
      autoRefreshToken: false,
    },
  });
  return client;
}

export async function inviaLinkRecupero(email: string): Promise<void> {
  const { error } = await clientRecupero().auth.resetPasswordForEmail(email, {
    redirectTo: createURL('nuova-password'),
  });
  if (error && error.code !== 'user_not_found') throw error;
}

export async function apriSessioneRecupero(codice: string, flusso?: string): Promise<void> {
  tokenRecupero = undefined;
  const { auth } = clientRecupero();
  let tokenVerificato: string | undefined;
  const { data: { subscription } } = auth.onAuthStateChange((evento, sessione) => {
    if (evento === 'PASSWORD_RECOVERY') tokenVerificato = sessione?.access_token;
  });
  try {
    const { data, error } = await auth.exchangeCodeForSession(codice, flusso ? { flowId: flusso } : undefined);
    if (error) throw error;
    if (!tokenVerificato || data.session?.access_token !== tokenVerificato) throw new Error('Link non valido.');
    tokenRecupero = tokenVerificato;
  } finally {
    subscription.unsubscribe();
  }
}

export async function salvaNuovaPassword(password: string): Promise<void> {
  const { auth } = clientRecupero();
  const { data, error } = await auth.getSession();
  if (error) throw error;
  if (!tokenRecupero || data.session?.access_token !== tokenRecupero) throw new Error('Sessione di recupero non valida.');

  const aggiornamento = await auth.updateUser({ password });
  if (aggiornamento.error) throw aggiornamento.error;
  tokenRecupero = undefined;
  await auth.signOut({ scope: 'local' }).catch(() => undefined);
}
