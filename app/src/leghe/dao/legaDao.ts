import type { Regolamento } from '@/leghe/validazione/regolamento';

type LegaRiga = { id: string; nome: string; partecipazione: { ruolo: string }[] };

export async function leggiLegheUtente(idLega?: string) {
  const { supabase } = await import('@/lib/supabase');
  const { data: { session }, error: erroreSessione } = await supabase.auth.getSession();
  if (erroreSessione) throw erroreSessione;
  if (!session) return null;

  const query = supabase.from('lega')
    .select('id,nome,partecipazione!inner(ruolo)')
    .eq('partecipazione.utente_id', session.user.id)
    .order('nome');
  if (idLega) query.eq('id', idLega);

  const { data, error } = await query.overrideTypes<LegaRiga[], { merge: false }>();
  if (error) throw error;
  return data.map(({ id, nome, partecipazione }) => ({
    id,
    nome,
    presidente: partecipazione[0]?.ruolo === 'presidente',
  }));
}

// Si usa require perché Jest non esegue import(), come in schedaDao.
function client() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/lib/supabase') as typeof import('@/lib/supabase')).supabase;
}

/** Una lega dell'elenco "Le mie leghe" (FD-RF-25, mockup FD-MU-6). */
export type LegaPartecipata = {
  id: string;
  nome: string;
  girone: string;
  partecipanti: number;
  presidente: boolean;
};

type PartecipazioneRiga = {
  ruolo: string;
  lega: { id: string; nome: string; girone: { nome: string }; partecipazione: { count: number }[] };
};

/**
 * Leghe a cui partecipa l'utente autenticato, in ordine di nome; null senza sessione.
 * L'elenco parte dalle sue righe di partecipazione: la RLS di lega fa leggere una lega
 * anche a chi ha solo un invito "inviato". Inviti e richieste in attesa stanno in invito,
 * quindi non compaiono e non entrano nel conteggio dei partecipanti.
 */
export async function leggiMieLeghe(): Promise<LegaPartecipata[] | null> {
  const supabase = client();
  const { data: { session }, error: erroreSessione } = await supabase.auth.getSession();
  if (erroreSessione) throw erroreSessione;
  if (!session) return null;

  const { data, error } = await supabase.from('partecipazione')
    .select('ruolo,lega(id,nome,girone(nome),partecipazione(count))')
    .eq('utente_id', session.user.id)
    .overrideTypes<PartecipazioneRiga[], { merge: false }>();
  if (error) throw error;

  return data
    .map(({ ruolo, lega }) => ({
      id: lega.id,
      nome: lega.nome,
      girone: lega.girone.nome,
      partecipanti: lega.partecipazione[0]?.count ?? 0,
      presidente: ruolo === 'presidente',
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

/**
 * Salva lega, regolamento e Presidente in un'unica operazione (crea_lega).
 * Senza regolamento valgono i default del database.
 */
export async function creaLega(
  nome: string,
  gironeId: number,
  regolamento?: Regolamento,
): Promise<string> {
  const { data, error } = await client().rpc('crea_lega', {
    p_nome: nome,
    p_girone_id: gironeId,
    ...(regolamento && {
      p_bonus_gol: regolamento.bonusGol,
      p_malus_ammonizione: regolamento.malusAmmonizione,
      p_bonus_pronostico_esatto: regolamento.bonusPronosticoEsatto,
    }),
  });

  if (error) throw error;
  return data as string;
}

export type Girone = { id: number; nome: string };

/** I gironi di Serie D, per il selettore del modulo "Crea nuova lega". */
export async function leggiGironi(): Promise<Girone[]> {
  const { data, error } = await client().from('girone').select('id,nome').order('nome');

  if (error) throw error;
  return data as Girone[];
}

export type MembroLega = { id: string; nomeUtente: string; presidente: boolean };

/**
 * Chi partecipa alla lega, Presidente per primo. I nomi vengono dalla vista
 * classifica_di_lega: la RLS di utente nasconde i profili degli altri.
 */
export async function leggiPartecipanti(idLega: string): Promise<MembroLega[]> {
  const [ruoli, nomi] = await Promise.all([
    client().from('partecipazione').select('utente_id,ruolo').eq('lega_id', idLega),
    client().from('classifica_di_lega').select('utente_id,nome_utente').eq('lega_id', idLega),
  ]);

  if (ruoli.error) throw ruoli.error;
  if (nomi.error) throw nomi.error;

  const nomePerUtente = new Map(
    (nomi.data as { utente_id: string; nome_utente: string }[]).map((riga) => [
      riga.utente_id,
      riga.nome_utente,
    ]),
  );
  return (ruoli.data as { utente_id: string; ruolo: string }[])
    .map(({ utente_id, ruolo }) => ({
      id: utente_id,
      nomeUtente: nomePerUtente.get(utente_id) ?? '',
      presidente: ruolo === 'presidente',
    }))
    .sort(
      (a, b) =>
        Number(b.presidente) - Number(a.presidente) || a.nomeUtente.localeCompare(b.nomeUtente),
    );
}
