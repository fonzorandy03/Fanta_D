import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import type { Session } from '@supabase/supabase-js';

import { leggiProfiloAccesso, type TipoAccount } from '@/account/dao/accessoDao';

type StatoSessione = 'caricamento' | 'ospite' | 'errore' | TipoAccount;

type ValoreSessione = {
  stato: StatoSessione;
  utenteId?: string;
  squadraCuoreDaScegliere?: boolean;
  riprova: () => void;
};

const SessioneContext = createContext<ValoreSessione | null>(null);
const caricaSupabase = () => import('@/lib/supabase');

export function SessioneProvider({
  children,
  caricaClient = caricaSupabase,
}: PropsWithChildren<{ caricaClient?: typeof caricaSupabase }>) {
  const [sessione, impostaSessione] = useState<Session | null>();
  const [tipo, impostaTipo] = useState<{ id: string; stato: TipoAccount | 'errore'; squadraCuoreDaScegliere?: boolean }>();
  const [tentativo, impostaTentativo] = useState(0);
  const id = sessione?.user.id;

  useEffect(() => {
    let attivo = true;
    let annullaIscrizione: (() => void) | undefined;

    async function osservaSessione() {
      const client = await caricaClient().catch(() => undefined);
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
  }, [caricaClient]);

  useEffect(() => {
    if (!id) return;

    let attivo = true;
    void leggiProfiloAccesso(id).then(
      ({ tipo, squadraCuoreId }) => {
        if (attivo) impostaTipo({ id, stato: tipo, squadraCuoreDaScegliere: tipo === 'standard' && squadraCuoreId === null });
      },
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

  const squadraCuoreDaScegliere = stato === 'standard' && tipo?.squadraCuoreDaScegliere;
  return (
    <SessioneContext.Provider value={{ stato, utenteId: id, squadraCuoreDaScegliere, riprova }}>
      {children}
    </SessioneContext.Provider>
  );
}

export function useSessione() {
  const sessione = useContext(SessioneContext);
  if (!sessione) throw new Error('SessioneProvider mancante');
  return sessione;
}
