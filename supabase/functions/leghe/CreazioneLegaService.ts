// Service della creazione di una lega (UC-FD-01, parte del nome).
// Ripete la validazione dell'app: la GUI non basta.
import type { LegaDAO } from './LegaDAO.ts';

// Formato del Test Plan 11.2.1
const FORMATO_NOME_LEGA = /^[A-Za-zÀ-ÿ0-9 '’-]{3,30}$/;
// smallint di PostgreSQL, il tipo di girone.id
const MASSIMO_SMALLINT = 32767;

export const MESSAGGIO_NOME_LEGA =
  "Il nome della lega deve contenere da 3 a 30 caratteri tra lettere, numeri, spazi, apostrofo o trattino";
export const MESSAGGIO_GIRONE = 'Seleziona il girone di Serie D di riferimento';

export type ErroreCampo = { campo: 'nomeLega' | 'girone_id'; messaggio: string };

export type EsitoCreazioneLega =
  | { ok: true; id: string }
  | { ok: false; errori: ErroreCampo[] };

/** Restituisce il nome senza spazi esterni, oppure undefined se non è valido. */
export function validaNomeLega(nomeLega: unknown): string | undefined {
  if (typeof nomeLega !== 'string') return undefined;
  const nome = nomeLega.trim();
  return FORMATO_NOME_LEGA.test(nome) ? nome : undefined;
}

function gironeValido(gironeId: unknown): gironeId is number {
  return (
    typeof gironeId === 'number' &&
    Number.isInteger(gironeId) &&
    gironeId > 0 &&
    gironeId <= MASSIMO_SMALLINT
  );
}

export class CreazioneLegaService {
  private readonly legaDAO: Pick<LegaDAO, 'creaLega'>;

  constructor(legaDAO: Pick<LegaDAO, 'creaLega'>) {
    this.legaDAO = legaDAO;
  }

  async creaLega(nomeLega: unknown, gironeId: unknown): Promise<EsitoCreazioneLega> {
    const nome = validaNomeLega(nomeLega);
    const errori: ErroreCampo[] = [];

    if (nome === undefined) {
      errori.push({ campo: 'nomeLega', messaggio: MESSAGGIO_NOME_LEGA });
    }
    if (!gironeValido(gironeId)) {
      errori.push({ campo: 'girone_id', messaggio: MESSAGGIO_GIRONE });
    }
    if (nome === undefined || !gironeValido(gironeId)) {
      return { ok: false, errori };
    }

    return { ok: true, id: await this.legaDAO.creaLega(nome, gironeId) };
  }
}
