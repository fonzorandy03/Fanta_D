import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

export default function AuthLayout() {
  const router = useRouter();
  const segments = useSegments();
  const sullaPaginaLogin = segments.at(-1) === 'login';

  useEffect(() => {
    if (!sullaPaginaLogin) return;

    let attivo = true;
    let annullaIscrizione: (() => void) | undefined;

    async function osservaSessione() {
      const client = await import('@/lib/supabase').catch(() => undefined);
      if (!attivo || !client) return;

      const { data: { subscription } } = client.supabase.auth.onAuthStateChange(
        (evento, sessione) => {
          if (sessione && (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION')) {
            router.replace('/');
          }
        },
      );
      annullaIscrizione = () => subscription.unsubscribe();
    }

    void osservaSessione();
    return () => {
      attivo = false;
      annullaIscrizione?.();
    };
  }, [router, sullaPaginaLogin]);

  return <Slot />;
}
