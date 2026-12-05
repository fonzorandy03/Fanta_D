import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import AppTabs from '@/components/app-tabs';
import { LegaCorrenteProvider } from '@/hooks/use-lega-corrente';

const caricaSupabase = () => import('@/lib/supabase');

export default function TabsLayout() {
  return <SchedeAutenticate caricaClient={caricaSupabase} />;
}

export function SchedeAutenticate({ caricaClient }: { caricaClient: typeof caricaSupabase }) {
  const [utenteId, impostaUtenteId] = useState<string | null>();

  useEffect(() => {
    let attivo = true;
    let annullaIscrizione: (() => void) | undefined;

    async function osservaSessione() {
      const client = await caricaClient().catch(() => undefined);
      if (!attivo) return;
      if (!client) {
        impostaUtenteId(null);
        return;
      }

      const { data: { subscription } } = client.supabase.auth.onAuthStateChange(
        (_evento, sessione) => impostaUtenteId(sessione?.user.id ?? null),
      );
      annullaIscrizione = () => subscription.unsubscribe();
    }

    void osservaSessione();
    return () => {
      attivo = false;
      annullaIscrizione?.();
    };
  }, [caricaClient]);

  if (utenteId === undefined) return null;
  if (utenteId === null) return <Redirect href="/login" />;

  return (
    <LegaCorrenteProvider key={utenteId}>
      <AppTabs />
    </LegaCorrenteProvider>
  );
}
