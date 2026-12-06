// Regole della dashboard della Home (card US_FD_33 e US_FD_34, mockup FD-MU-6):
// quale scheda mostrare in "Risultato della giornata", gli ultimi incontri
// della lega e la posizione in classifica.
import type { ClassificaDiLega } from '@/punteggi/dao/classificaDao';
import type { GiornataDiSchede, SchedaInElenco } from '@/schede/dao/schedaDao';

export const MESSAGGI_HOME = {
  giornate: 'Impossibile caricare i risultati della lega.',
  posizione: 'Impossibile caricare la classifica.',
  nessunaPartita: 'Nessuna partita in casa in programma',
  scegliSquadra: 'Scegli la squadra del cuore',
  nessunaGiornata: 'Nessuna giornata pubblicata',
  scegliLega: 'Apri una lega da «Le mie leghe» per vedere risultato e classifica',
} as const;

/** Punti presi in una giornata: la somma delle schede dell'utente. */
export type IncontroLega = { numeroGiornata: number; punti: number };

export type RisultatoGiornata = {
  numeroGiornata: number;
  idScheda: string;
  squadraCasa: string;
  squadraOspite: string;
  golCasa: number;
  golOspite: number;
  puntiScheda: number;
};

const pubblicate = (giornate: GiornataDiSchede[]) =>
  giornate.filter((giornata) => giornata.pubblicata).sort((a, b) => a.numero - b.numero);

/**
 * Le ultime giornate pubblicate, dalla più vecchia alla più nuova, con i punti
 * delle schede dell'utente; una scheda senza punteggio vale 0.
 */
export function ultimiIncontri(giornate: GiornataDiSchede[], quanti = 3): IncontroLega[] {
  return pubblicate(giornate).slice(-quanti).map((giornata) => ({
    numeroGiornata: giornata.numero,
    punti: giornata.schede.reduce((somma, scheda) => somma + (scheda.punteggio ?? 0), 0),
  }));
}

/** La prima scheda, per orario, dell'ultima giornata pubblicata; null se non ce n'è. */
export function schedaDelRisultato(
  giornate: GiornataDiSchede[],
): { numeroGiornata: number; scheda: SchedaInElenco } | null {
  const ultima = pubblicate(giornate).filter((giornata) => giornata.schede.length > 0).at(-1);
  if (!ultima) return null;
  const [scheda] = [...ultima.schede].sort((a, b) =>
    a.dataOra.localeCompare(b.dataOra) || a.squadraCasa.localeCompare(b.squadraCasa));
  return { numeroGiornata: ultima.numero, scheda };
}

/** La giornata più recente non ancora pubblicata ("Giornata 11" sotto Schede). */
export function giornataInCorso(giornate: GiornataDiSchede[]): number | null {
  const numeri = giornate.filter((giornata) => !giornata.pubblicata).map((giornata) => giornata.numero);
  return numeri.length > 0 ? Math.max(...numeri) : null;
}

/** Posizione dell'utente; null prima della prima giornata pubblicata (sarebbero tutti primi). */
export function posizioneMia(classifica: ClassificaDiLega): number | null {
  if (classifica.ultimaGiornata === null) return null;
  return classifica.righe.find((riga) => riga.sonoIo)?.posizione ?? null;
}
