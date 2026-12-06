import {
  leggiGiornataCorrente,
  salvaPartiteGiornata,
  type Partita,
} from '@/schede/dao/giornataDao';
import {
  eDivieto,
  MESSAGGI,
  messaggioErroreSalvataggio,
  validaSelezione,
} from '@/schede/validazione/selezionePartite';

export type GiornataDaConfigurare = { girone: string; numeroGiornata: number; partite: Partita[] };

export type EsitoCaricamento =
  | { stato: 'pronta'; giornata: GiornataDaConfigurare }
  | { stato: 'vietata'; messaggio: string }
  | { stato: 'non_disponibile'; messaggio: string };

export type EsitoSalvataggio = { ok: true } | { ok: false; errore: string };

const CALENDARIO_NON_DISPONIBILE: EsitoCaricamento = {
  stato: 'non_disponibile',
  messaggio: MESSAGGI.calendarioNonDisponibile,
};

export const ConfigurazioneGiornataControl = {
  async caricaPartite(idLega: string): Promise<EsitoCaricamento> {
    try {
      const { girone, numeroGiornata, partite } = await leggiGiornataCorrente(idLega);
      if (numeroGiornata === null || partite.length === 0) return CALENDARIO_NON_DISPONIBILE;
      return { stato: 'pronta', giornata: { girone, numeroGiornata, partite } };
    } catch (errore) {
      if (eDivieto(errore)) return { stato: 'vietata', messaggio: MESSAGGI.soloPresidente };
      return CALENDARIO_NON_DISPONIBILE;
    }
  },

  async salva(idLega: string, numeroGiornata: number, partite: number[]): Promise<EsitoSalvataggio> {
    const erroreSelezione = validaSelezione(partite);
    if (erroreSelezione) return { ok: false, errore: erroreSelezione };

    try {
      await salvaPartiteGiornata(idLega, numeroGiornata, partite);
      return { ok: true };
    } catch (errore) {
      return { ok: false, errore: messaggioErroreSalvataggio(errore) };
    }
  },
};
