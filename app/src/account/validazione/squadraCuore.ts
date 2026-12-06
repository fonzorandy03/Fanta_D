// Scelta della squadra del cuore (UC-FD-04, card US_FD_31): la squadra deve
// essere una di quelle dell'elenco mostrato all'utente.

export type Squadra = { id: number; nome: string };

export const MESSAGGIO_SQUADRA = 'Seleziona una squadra del cuore dall’elenco';

export function validaSquadraCuore(
  squadraId: number | undefined,
  squadre: readonly Squadra[],
): string | undefined {
  if (squadraId === undefined || !squadre.some((squadra) => squadra.id === squadraId)) {
    return MESSAGGIO_SQUADRA;
  }
}
