// Controlli e messaggi del calcolo della giornata (UC-FD-07, passi 1-6) e
// della pubblicazione (passi 7 e 8). I messaggi del server sono gli stessi
// delle funzioni calcola_giornata e pubblica_giornata.
export const MESSAGGI = {
  nessunaGiornata: 'Seleziona una giornata da calcolare',
  datiNonDisponibili: 'I dati della giornata non sono ancora disponibili. Riprova più tardi.',
  partiteNonConcluse: 'Le partite della giornata non sono ancora concluse',
  giaPubblicata: 'La giornata è già stata pubblicata',
  soloPresidente: 'Solo il Presidente di Lega può calcolare la giornata',
  calcoloNonRiuscito: 'Calcolo non riuscito. Riprova più tardi.',
  elencoNonDisponibile: 'Giornate non disponibili. Riprova più tardi.',
  nessunaDaCalcolare: 'Non ci sono giornate da calcolare.',
  soloPresidentePubblica: 'Solo il Presidente di Lega può pubblicare la giornata',
  daCalcolare: 'Calcola la giornata prima di pubblicarla',
  pubblicazioneNonRiuscita: 'Pubblicazione non riuscita. Riprova.',
} as const;

const ERRORI_DA_MOSTRARE: string[] = [
  MESSAGGI.nessunaGiornata,
  MESSAGGI.datiNonDisponibili,
  MESSAGGI.partiteNonConcluse,
  MESSAGGI.giaPubblicata,
  MESSAGGI.soloPresidente,
];

// 4.a: il calcolo parte solo con una giornata selezionata. Che i voti ci
// siano (4.b) lo decide il server, che li legge al momento del calcolo.
export function validaSelezioneGiornata(idGiornata: string | undefined): string | undefined {
  return idGiornata ? undefined : MESSAGGI.nessunaGiornata;
}

export function eDivieto(errore: unknown): boolean {
  return !!errore && typeof errore === 'object' && 'code' in errore && errore.code === '42501';
}

// Gli errori previsti dallo use case passano così come sono, gli altri
// (rete, database) diventano un messaggio generico.
export function messaggioErroreCalcolo(errore: unknown): string {
  if (eDivieto(errore)) return MESSAGGI.soloPresidente;

  const messaggio = messaggioDelServer(errore);
  return messaggio && ERRORI_DA_MOSTRARE.includes(messaggio) ? messaggio : MESSAGGI.calcoloNonRiuscito;
}

const ERRORI_PUBBLICAZIONE_DA_MOSTRARE: string[] = [MESSAGGI.giaPubblicata, MESSAGGI.daCalcolare];

// 8.a: gli errori imprevisti diventano un messaggio che invita a riprovare.
export function messaggioErrorePubblicazione(errore: unknown): string {
  if (eDivieto(errore)) return MESSAGGI.soloPresidentePubblica;

  const messaggio = messaggioDelServer(errore);
  return messaggio && ERRORI_PUBBLICAZIONE_DA_MOSTRARE.includes(messaggio)
    ? messaggio
    : MESSAGGI.pubblicazioneNonRiuscita;
}

export function messaggioDelServer(errore: unknown): string | undefined {
  return errore && typeof errore === 'object' && 'message' in errore && typeof errore.message === 'string'
    ? errore.message
    : undefined;
}

// Per esempio "7,5", "0" o "-0,5". I punti sono multipli di 0,5, quindi
// non serve arrotondare.
export function formattaPunti(punti: number): string {
  return String(punti).replace('.', ',');
}

// Punti presi in una giornata, con il segno: "+15", "+0", "-0,5".
export function formattaVariazione(punti: number): string {
  return `${punti >= 0 ? '+' : ''}${formattaPunti(punti)}`;
}
