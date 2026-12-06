// Controlli e messaggi della compilazione della scheda partita (UC-FD-02).
// I messaggi sono gli stessi della funzione salva_scheda.
export const CALCIATORI_DA_SCHIERARE = 5;
export const GOL_MASSIMI = 20;

const PREFISSO_MANCA_SQUADRA = 'Non puoi salvare: manca almeno un calciatore del ';

export const MESSAGGI = {
  risultatoNonValido: 'Il risultato deve essere composto da numeri interi tra 0 e 20',
  numeroCalciatori: 'Devi schierare esattamente 5 calciatori',
  calciatoriEstranei: 'I calciatori scelti non giocano in questa partita',
  nonModificabile: 'La scheda non è più modificabile',
  maiSalvata: 'Pronostico non inserito o calciatori non schierati',
  nonTua: 'Questa scheda non è tua',
  nonPartecipi: 'Non partecipi a questa lega',
  schedeNonDisponibili: 'Schede non disponibili. Riprova più tardi.',
  salvataggioNonRiuscito: 'Salvataggio non riuscito. Riprova più tardi.',
  salvataggioRiuscito: 'Scheda salvata',
  nessunaScheda: 'Non ci sono ancora schede: il Presidente di Lega deve scegliere le partite.',
} as const;

export function messaggioMancaSquadra(squadra: string): string {
  return `${PREFISSO_MANCA_SQUADRA}${squadra}`;
}

// Un numero intero tra 0 e 20, altrimenti undefined.
export function leggiGol(testo: string): number | undefined {
  const pulito = testo.trim();
  if (!/^\d+$/.test(pulito)) return undefined;
  const gol = Number(pulito);
  return gol <= GOL_MASSIMI ? gol : undefined;
}

type Squadra = { nome: string; calciatori: readonly { id: number }[] };

export function validaCalciatori(
  scelti: readonly number[],
  squadraCasa: Squadra,
  squadraOspite: Squadra,
): string | undefined {
  const distinti = new Set(scelti);
  if (scelti.length !== CALCIATORI_DA_SCHIERARE || distinti.size !== CALCIATORI_DA_SCHIERARE) {
    return MESSAGGI.numeroCalciatori;
  }

  const schieratiDi = (squadra: Squadra) =>
    squadra.calciatori.filter((calciatore) => distinti.has(calciatore.id)).length;

  if (schieratiDi(squadraCasa) + schieratiDi(squadraOspite) !== CALCIATORI_DA_SCHIERARE) {
    return MESSAGGI.calciatoriEstranei;
  }

  const assente = [squadraCasa, squadraOspite].find((squadra) => schieratiDi(squadra) === 0);
  return assente ? messaggioMancaSquadra(assente.nome) : undefined;
}

function leggiCampo(errore: unknown, campo: 'code' | 'message'): string | undefined {
  if (!errore || typeof errore !== 'object') return undefined;
  const valore = (errore as Record<string, unknown>)[campo];
  return typeof valore === 'string' ? valore : undefined;
}

export function eDivieto(errore: unknown): boolean {
  return leggiCampo(errore, 'code') === '42501';
}

export type ErroreDiSalvataggio = {
  campo: 'risultato' | 'calciatori' | 'generale';
  messaggio: string;
};

// Gli errori previsti dallo use case passano così come sono, accanto al loro
// campo; gli altri (rete, database) diventano un messaggio generico.
export function erroreDiSalvataggio(errore: unknown): ErroreDiSalvataggio {
  if (eDivieto(errore)) return { campo: 'generale', messaggio: MESSAGGI.nonTua };

  const messaggio = leggiCampo(errore, 'message');

  if (messaggio === MESSAGGI.risultatoNonValido) return { campo: 'risultato', messaggio };

  if (
    messaggio === MESSAGGI.numeroCalciatori ||
    messaggio === MESSAGGI.calciatoriEstranei ||
    messaggio?.startsWith(PREFISSO_MANCA_SQUADRA)
  ) {
    return { campo: 'calciatori', messaggio };
  }

  return { campo: 'generale', messaggio: MESSAGGI.salvataggioNonRiuscito };
}
