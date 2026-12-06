import type { LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

/**
 * La lega a cui portano Schede, Classifica e "Accesso rapido": quella aperta
 * per ultima; se non ce n'è una e l'utente ha una sola lega, quella; se ne ha
 * più di una, nessuna (si sceglie prima la lega).
 */
export function scegliLegaAttiva(leghe: LegaUtente[], idCorrente: string | null): LegaUtente | null {
  const corrente = leghe.find((lega) => lega.id === idCorrente);
  if (corrente) return corrente;
  return leghe.length === 1 ? leghe[0] : null;
}
