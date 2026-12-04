// Stessa regola di CreazioneLegaService (UC-FD-01 passo 4, Test Plan 11.2.1).
const FORMATO_NOME_LEGA = /^[A-Za-zÀ-ÿ0-9 '’-]{3,30}$/;

export const MESSAGGIO_NOME_LEGA =
  "Il nome della lega deve contenere da 3 a 30 caratteri tra lettere, numeri, spazi, apostrofo o trattino";

export type EsitoNomeLega = { ok: true; nome: string } | { ok: false; errore: string };

export function validaNomeLega(nomeLega: string): EsitoNomeLega {
  const nome = nomeLega.trim();
  return FORMATO_NOME_LEGA.test(nome)
    ? { ok: true, nome }
    : { ok: false, errore: MESSAGGIO_NOME_LEGA };
}
