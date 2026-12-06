// Messaggi e testi della consultazione della classifica di lega (FD-RF-07,
// mockup FD-MU-19). Il messaggio di divieto è lo stesso della funzione
// classifica_lega.
export const MESSAGGI_CLASSIFICA = {
  soloPartecipanti: 'Solo i partecipanti della lega possono consultare la classifica',
  nonDisponibile: 'Classifica non disponibile. Riprova più tardi.',
  nessunaPubblicata:
    'Nessuna giornata è ancora stata pubblicata: la classifica si aggiorna con la prima pubblicazione.',
  notaPresidente: 'Modifica manuale dei punti: visibile solo al Presidente di Lega',
} as const;

// Per esempio "Lega Irpinia · aggiornata alla Giornata 12"; senza giornate
// pubblicate solo il nome della lega.
export function sottotitoloClassifica(lega: string, ultimaGiornata: number | null): string {
  return ultimaGiornata === null ? lega : `${lega} · aggiornata alla Giornata ${ultimaGiornata}`;
}

export function nomeInClassifica(partecipante: string, sonoIo: boolean): string {
  return sonoIo ? `${partecipante} (tu)` : partecipante;
}
