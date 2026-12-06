// Controlli e messaggi della modifica manuale dei punti (UC-FD-08, FD-RF-27).
// I messaggi dei passi 4.a, 4.b e 4.c sono quelli del RAD, e sono gli stessi
// della funzione modifica_punti del database; il segno meno di 4.c è U+2212.
import { eDivieto, messaggioDelServer } from '@/punteggi/validazione/calcoloGiornata';

export const MESSAGGI_MODIFICA = {
  vuoto: 'Inserisci un valore per i punti',
  formato: 'Il punteggio deve essere un numero con al massimo un decimale pari a 0 o 5',
  intervallo: 'Il punteggio deve essere compreso tra −100 e 2000',
  soloPresidente: 'Solo il Presidente di Lega può modificare i punti',
  // 5.a: il RAD chiede solo di dire che l'operazione non è andata a buon fine
  nonRiuscita: 'L’operazione non è andata a buon fine: i punti non sono stati modificati. Riprova.',
} as const;

const MINIMO = -100;
const MASSIMO = 2000;

export type EsitoValidazionePunti = { ok: true; punti: number } | { ok: false; errore: string };

// Accetta la virgola o il punto come separatore e il segno meno "-" o "−".
// Un numero valido ha al massimo una cifra decimale, 0 o 5 (come 168,5).
export function validaPunti(testo: string): EsitoValidazionePunti {
  const valore = testo.trim().replace('−', '-').replace(',', '.');

  if (valore === '') return { ok: false, errore: MESSAGGI_MODIFICA.vuoto };
  if (!/^-?\d+(\.[05])?$/.test(valore)) return { ok: false, errore: MESSAGGI_MODIFICA.formato };

  const punti = Number(valore) + 0; // + 0 toglie il segno a "-0"
  if (punti < MINIMO || punti > MASSIMO) return { ok: false, errore: MESSAGGI_MODIFICA.intervallo };

  return { ok: true, punti };
}

const ERRORI_DEL_CAMPO: string[] = [
  MESSAGGI_MODIFICA.vuoto,
  MESSAGGI_MODIFICA.formato,
  MESSAGGI_MODIFICA.intervallo,
];

// Se il server rifiuta il valore (non dovrebbe: l'app lo controlla prima) il
// messaggio va sotto il campo; ogni altro errore è un salvataggio non riuscito (5.a).
export function esitoErroreModifica(errore: unknown): { campo?: string; generale?: string } {
  const messaggio = messaggioDelServer(errore);

  if (messaggio && ERRORI_DEL_CAMPO.includes(messaggio)) return { campo: messaggio };
  if (eDivieto(errore)) return { generale: MESSAGGI_MODIFICA.soloPresidente };
  return { generale: MESSAGGI_MODIFICA.nonRiuscita };
}

export function messaggioConfermaModifica(partecipante: string, punti: string): string {
  return `I punti di ${partecipante} sono pari a ${punti}`;
}
