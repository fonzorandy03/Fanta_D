import { creaLega } from '@/leghe/dao/legaDao';
import { validaNomeLega } from '@/leghe/validazione/nomeLega';

export const MESSAGGIO_GIRONE = 'Seleziona il girone di Serie D di riferimento';
export const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';

// smallint di PostgreSQL, il tipo di girone.id
const MASSIMO_SMALLINT = 32767;

export type EsitoCreazioneLega =
  | { ok: true; id: string }
  | { ok: false; nome?: string; girone?: string; generale?: string };

function gironeValido(gironeId: number | undefined): gironeId is number {
  return (
    gironeId !== undefined &&
    Number.isInteger(gironeId) &&
    gironeId > 0 &&
    gironeId <= MASSIMO_SMALLINT
  );
}

export const CreazioneLegaControl = {
  // UC-FD-01: la lega si salva solo se nome e girone sono validi
  async creaLega(nomeLega: string, gironeId?: number): Promise<EsitoCreazioneLega> {
    const nome = validaNomeLega(nomeLega);
    const girone = gironeValido(gironeId);

    if (!nome.ok || !girone) {
      return {
        ok: false,
        nome: nome.ok ? undefined : nome.errore,
        girone: girone ? undefined : MESSAGGIO_GIRONE,
      };
    }

    try {
      return { ok: true, id: await creaLega(nome.nome, gironeId) };
    } catch {
      return { ok: false, generale: MESSAGGIO_SALVATAGGIO };
    }
  },
};
