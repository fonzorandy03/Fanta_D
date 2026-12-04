import {
  leggiMieSchede,
  leggiScheda,
  salvaScheda,
  type LeMieSchede,
  type Scheda,
} from '@/schede/dao/schedaDao';
import {
  eDivieto,
  erroreDiSalvataggio,
  leggiGol,
  MESSAGGI,
  validaCalciatori,
} from '@/schede/validazione/scheda';

type NonLeggibile = { stato: 'vietata' | 'non_disponibile'; messaggio: string };

export type EsitoElenco = ({ stato: 'pronto' } & LeMieSchede) | NonLeggibile;

export type EsitoScheda = { stato: 'aperta' | 'chiusa'; scheda: Scheda } | NonLeggibile;

export type Compilazione = { golCasa: string; golOspite: string; calciatori: number[] };

export type EsitoCompilazione =
  // la scheda restituita contiene quanto è stato appena salvato
  | { esito: 'salvata'; scheda: Scheda }
  // la giornata è iniziata: la scheda restituita è quella rimasta sul server
  | { esito: 'chiusa'; scheda: Scheda }
  | { esito: 'errore'; risultato?: string; calciatori?: string; generale?: string };

function nonLeggibile(errore: unknown, divieto: string): NonLeggibile {
  return eDivieto(errore)
    ? { stato: 'vietata', messaggio: divieto }
    : { stato: 'non_disponibile', messaggio: MESSAGGI.schedeNonDisponibili };
}

// Rilegge la scheda per sapere dal server se la giornata è iniziata. Se la
// lettura non riesce si mostrano comunque gli errori dei dati.
async function schedaChiusaNelFrattempo(idScheda: string): Promise<Scheda | undefined> {
  try {
    const scheda = await leggiScheda(idScheda);
    return scheda.chiusa ? scheda : undefined;
  } catch {
    return undefined;
  }
}

function conCompilazione(
  scheda: Scheda,
  golCasa: number,
  golOspite: number,
  calciatori: number[],
): Scheda {
  const segna = (squadra: Scheda['squadraCasa']) => ({
    ...squadra,
    calciatori: squadra.calciatori.map((c) => ({ ...c, schierato: calciatori.includes(c.id) })),
  });

  return {
    ...scheda,
    golCasa,
    golOspite,
    salvataAlmenoUnaVolta: true,
    squadraCasa: segna(scheda.squadraCasa),
    squadraOspite: segna(scheda.squadraOspite),
  };
}

export const CompilazioneSchedaControl = {
  async caricaElenco(idLega: string): Promise<EsitoElenco> {
    try {
      return { stato: 'pronto', ...(await leggiMieSchede(idLega)) };
    } catch (errore) {
      return nonLeggibile(errore, MESSAGGI.nonPartecipi);
    }
  },

  async caricaScheda(idScheda: string): Promise<EsitoScheda> {
    try {
      const scheda = await leggiScheda(idScheda);
      return { stato: scheda.chiusa ? 'chiusa' : 'aperta', scheda };
    } catch (errore) {
      return nonLeggibile(errore, MESSAGGI.nonTua);
    }
  },

  async salva(scheda: Scheda, compilazione: Compilazione): Promise<EsitoCompilazione> {
    const golCasa = leggiGol(compilazione.golCasa);
    const golOspite = leggiGol(compilazione.golOspite);
    const erroreCalciatori = validaCalciatori(
      compilazione.calciatori,
      scheda.squadraCasa,
      scheda.squadraOspite,
    );

    if (golCasa === undefined || golOspite === undefined || erroreCalciatori) {
      // la chiusura conta più degli errori nei dati (4.d)
      const chiusa = await schedaChiusaNelFrattempo(scheda.id);
      if (chiusa) return { esito: 'chiusa', scheda: chiusa };

      return {
        esito: 'errore',
        risultato:
          golCasa === undefined || golOspite === undefined
            ? MESSAGGI.risultatoNonValido
            : undefined,
        calciatori: erroreCalciatori,
      };
    }

    try {
      const risposta = await salvaScheda(scheda.id, golCasa, golOspite, compilazione.calciatori);

      if (risposta.esito === 'chiusa') {
        return {
          esito: 'chiusa',
          scheda: {
            ...scheda,
            chiusa: true,
            salvataAlmenoUnaVolta: risposta.salvataAlmenoUnaVolta,
          },
        };
      }

      return {
        esito: 'salvata',
        scheda: conCompilazione(scheda, golCasa, golOspite, compilazione.calciatori),
      };
    } catch (errore) {
      const { campo, messaggio } = erroreDiSalvataggio(errore);
      return { esito: 'errore', [campo]: messaggio };
    }
  },
};
