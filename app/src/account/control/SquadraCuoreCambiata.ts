// Segnale "la squadra del cuore è cambiata". Lo manda GestioneSquadraControl
// dopo un salvataggio riuscito (UC-FD-04, passo 5 e flusso 1.b4); lo ascolta
// chi mostra dati che dipendono dalla squadra, come il calendario delle
// partite in casa (US_FD_09), anche se la sua schermata è già montata ma
// non in primo piano (le tab restano montate). Un salvataggio fallito (5.a1)
// non manda niente: i dati restano quelli della squadra di prima.
import { useSyncExternalStore } from 'react';

let versione = 0;
const ascoltatori = new Set<() => void>();

export function notificaSquadraCuoreCambiata(): void {
  versione += 1;
  ascoltatori.forEach((ascoltatore) => ascoltatore());
}

function iscrivi(ascoltatore: () => void): () => void {
  ascoltatori.add(ascoltatore);
  return () => {
    ascoltatori.delete(ascoltatore);
  };
}

const leggiVersione = () => versione;

/** Un numero che cresce a ogni cambio di squadra del cuore riuscito. */
export function useVersioneSquadraCuore(): number {
  return useSyncExternalStore(iscrivi, leggiVersione, leggiVersione);
}
