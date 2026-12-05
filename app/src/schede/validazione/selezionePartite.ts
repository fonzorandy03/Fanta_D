// Controlli e messaggi della scelta delle partite di giornata (UC-FD-03).
// I messaggi del server sono gli stessi della funzione salva_partite_giornata.
export const MESSAGGI = {
  nessunaPartita: 'Seleziona almeno una partita prima di salvare',
  giornataIniziata: 'La giornata è già iniziata: le partite non possono più essere modificate',
  partiteNonValide: 'Le partite scelte non appartengono al girone della lega o alla giornata corrente',
  soloPresidente: 'Solo il Presidente di Lega può scegliere le partite di giornata',
  calendarioNonDisponibile: 'Calendario non disponibile. Riprova più tardi.',
  salvataggioNonRiuscito: 'Salvataggio non riuscito. Riprova più tardi.',
  salvataggioRiuscito: 'Partite salvate. Le schede sono state aggiornate.',
} as const;

const ERRORI_DA_MOSTRARE: string[] = [
  MESSAGGI.nessunaPartita,
  MESSAGGI.giornataIniziata,
  MESSAGGI.partiteNonValide,
  MESSAGGI.soloPresidente,
];

export function validaSelezione(partite: readonly number[]): string | undefined {
  return partite.length === 0 ? MESSAGGI.nessunaPartita : undefined;
}

export function eDivieto(errore: unknown): boolean {
  return !!errore && typeof errore === 'object' && 'code' in errore && errore.code === '42501';
}

// Gli errori previsti dallo use case passano così come sono, gli altri
// (rete, database) diventano un messaggio generico.
export function messaggioErroreSalvataggio(errore: unknown): string {
  if (eDivieto(errore)) return MESSAGGI.soloPresidente;

  if (
    errore &&
    typeof errore === 'object' &&
    'message' in errore &&
    typeof errore.message === 'string' &&
    ERRORI_DA_MOSTRARE.includes(errore.message)
  ) {
    return errore.message;
  }

  return MESSAGGI.salvataggioNonRiuscito;
}
