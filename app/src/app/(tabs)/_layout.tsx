import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import AppTabs from '@/components/app-tabs';
import { LegaCorrenteProvider } from '@/hooks/use-lega-corrente';

export default function TabsLayout() {
  const [utenteId, impostaUtenteId] = useState<string | null>();

  useEffect(() => {
    let attivo = true;
    let annullaIscrizione: (() => void) | undefined;

    async function osservaSessione() {
      const client = await import('@/lib/supabase').catch(() => undefined);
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
  }, []);

  if (utenteId === undefined) return null;
  if (utenteId === null) return <Redirect href="/login" />;

  return (
    <LegaCorrenteProvider key={utenteId}>
      <AppTabs />
    </LegaCorrenteProvider>
  );
}
