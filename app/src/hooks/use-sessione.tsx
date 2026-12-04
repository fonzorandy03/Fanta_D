import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import type { Session } from '@supabase/supabase-js';

import { leggiTipoAccount, type TipoAccount } from '@/account/dao/accessoDao';

type StatoSessione = 'caricamento' | 'ospite' | 'errore' | TipoAccount;

const SessioneContext = createContext<{ stato: StatoSessione; riprova: () => void } | null>(null);

export function SessioneProvider({ children }: PropsWithChildren) {
  const [sessione, impostaSessione] = useState<Session | null>();
  const [tipo, impostaTipo] = useState<{ id: string; stato: TipoAccount | 'errore' }>();
  const [tentativo, impostaTentativo] = useState(0);
  const id = sessione?.user.id;

  useEffect(() => {
    let attivo = true;
    let annullaIscrizione: (() => void) | undefined;

    async function osservaSessione() {
      const client = await import('@/lib/supabase').catch(() => undefined);
      if (!attivo) return;
      if (!client) {
        impostaSessione(null);
        return;
      }

      const { data: { subscription } } = client.supabase.auth.onAuthStateChange(
        (_evento, nuovaSessione) => {
          if (!nuovaSessione) impostaTipo(undefined);
          impostaSessione(nuovaSessione);
        },
      );
      annullaIscrizione = () => subscription.unsubscribe();
    }

    void osservaSessione();
    return () => {
      attivo = false;
      annullaIscrizione?.();
    };
  }, []);

  useEffect(() => {
    if (!id) return;

    let attivo = true;
    void leggiTipoAccount(id).then(
      (stato) => { if (attivo) impostaTipo({ id, stato }); },
      () => { if (attivo) impostaTipo({ id, stato: 'errore' }); },
    );
    return () => { attivo = false; };
  }, [id, sessione, tentativo]);

  let stato: StatoSessione = 'caricamento';
  if (sessione === null) stato = 'ospite';
  else if (tipo && tipo.id === id) stato = tipo.stato;

  function riprova() {
    impostaTipo(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  return <SessioneContext.Provider value={{ stato, riprova }}>{children}</SessioneContext.Provider>;
}

export function useSessione() {
  const sessione = useContext(SessioneContext);
  if (!sessione) throw new Error('SessioneProvider mancante');
  return sessione;
}
