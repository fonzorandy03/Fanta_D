// Testi della dashboard della Home (mockup FD-MU-6).
import { formattaDataOra } from '@/schede/boundary/formattazionePartita';

/**
 * "Prossima partita in casa · dom 22 nov, 14:30": il maiuscolo del mockup lo
 * dà lo stile, così i lettori di schermo leggono parole normali.
 */
export function etichettaProssimaPartita(dataOra?: string): string {
  const titolo = 'Prossima partita in casa';
  return dataOra ? `${titolo} · ${formattaDataOra(dataOra).replace(' · ', ', ')}` : titolo;
}

/** "1°", oppure "–" quando la posizione non c'è. */
export function formattaPosizione(posizione: number | null | undefined): string {
  return posizione == null ? '–' : `${posizione}°`;
}
