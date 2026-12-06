import { gestisciEliminazioneUtente } from './eliminaUtente.ts';

Deno.serve((richiesta) => gestisciEliminazioneUtente(richiesta, {
  url: Deno.env.get('SUPABASE_URL'),
  chiavePubblica: Deno.env.get('SUPABASE_ANON_KEY'),
  chiaveServer: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
}));
