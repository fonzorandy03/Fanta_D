import { creaLega, leggiGironi, type Girone } from '@/leghe/dao/legaDao';
import { validaNomeLega } from '@/leghe/validazione/nomeLega';
import { validaRegolamento, type Regolamento } from '@/leghe/validazione/regolamento';

export const MESSAGGIO_GIRONE = 'Seleziona il girone di Serie D di riferimento';
export const MESSAGGIO_SALVATAGGIO = 'Salvataggio non riuscito. Riprova più tardi.';
export const MESSAGGIO_GIRONI = 'Impossibile caricare i gironi di Serie D.';

// smallint di PostgreSQL, il tipo di girone.id
const MASSIMO_SMALLINT = 32767;

export type EsitoCreazioneLega =
  | { ok: true; id: string }
  | {
      ok: false;
      nome?: string;
      girone?: string;
      generale?: string;
      bonusGol?: string;
      malusAmmonizione?: string;
      bonusPronosticoEsatto?: string;
    };

export type EsitoGironi = { ok: true; gironi: Girone[] } | { ok: false; errore: string };

function gironeValido(gironeId: number | undefined): gironeId is number {
  return (
    gironeId !== undefined &&
    Number.isInteger(gironeId) &&
    gironeId > 0 &&
    gironeId <= MASSIMO_SMALLINT
  );
}

export const CreazioneLegaControl = {
  // UC-FD-01: la lega si salva solo se nome e girone sono validi, e il
  // regolamento quando è indicato (altrimenti valgono i default del database)
  async creaLega(
    nomeLega: string,
    gironeId?: number,
    regolamento?: Regolamento,
  ): Promise<EsitoCreazioneLega> {
    const nome = validaNomeLega(nomeLega);
    const girone = gironeValido(gironeId);
    const errori = regolamento ? validaRegolamento(regolamento) : {};

    if (!nome.ok || !girone || Object.keys(errori).length > 0) {
      return {
        ok: false,
        nome: nome.ok ? undefined : nome.errore,
        girone: girone ? undefined : MESSAGGIO_GIRONE,
        ...errori,
      };
    }

    try {
      const id = regolamento
        ? await creaLega(nome.nome, gironeId, regolamento)
        : await creaLega(nome.nome, gironeId);
      return { ok: true, id };
    } catch {
      return { ok: false, generale: MESSAGGIO_SALVATAGGIO };
    }
  },

  async elencoGironi(): Promise<EsitoGironi> {
    try {
      return { ok: true, gironi: await leggiGironi() };
    } catch {
      return { ok: false, errore: MESSAGGIO_GIRONI };
    }
  },
};
