import { leggiClassifica, type ClassificaDiLega } from '@/punteggi/dao/classificaDao';
import { eDivieto } from '@/punteggi/validazione/calcoloGiornata';
import { MESSAGGI_CLASSIFICA } from '@/punteggi/validazione/classifica';

export type EsitoClassifica =
  | ({ stato: 'pronta' } & ClassificaDiLega)
  | { stato: 'vietata' | 'non_disponibile'; messaggio: string };

// Consultazione della classifica di lega (FD-RF-07): la graduatoria dei
// partecipanti in base ai punteggi pubblicati.
export const ConsultazioneClassificaControl = {
  async consultaClassifica(idLega: string): Promise<EsitoClassifica> {
    try {
      return { stato: 'pronta', ...(await leggiClassifica(idLega)) };
    } catch (errore) {
      return eDivieto(errore)
        ? { stato: 'vietata', messaggio: MESSAGGI_CLASSIFICA.soloPartecipanti }
        : { stato: 'non_disponibile', messaggio: MESSAGGI_CLASSIFICA.nonDisponibile };
    }
  },
};
