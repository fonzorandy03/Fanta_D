// Dati del calendario delle partite in casa della squadra del cuore attuale
// (US_FD_09). Si ricaricano:
//  - quando la schermata torna in primo piano (le tab restano montate, e
//    "oggi" e le prossime partite cambiano col tempo);
//  - subito dopo un cambio di squadra del cuore riuscito (segnale di
//    GestioneSquadraControl), anche se la schermata è già montata ma non in
//    primo piano.
// Squadra, mese e prossime partite arrivano insieme dal Control: mai il nome
// di una squadra con le partite di un'altra. Dopo un cambio di squadra i dati
// della squadra di prima spariscono (caricamento) finché non arrivano quelli
// nuovi. Una risposta arrivata dopo un'altra richiesta più recente si scarta.
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useVersioneSquadraCuore } from '@/account/control/SquadraCuoreCambiata';
import {
  ConsultazioneCalendarioControl,
  type EsitoCalendario,
} from '@/dati-sportivi/control/ConsultazioneCalendarioControl';
import { meseDi, spostaMese, stessoMese, type Mese, type PartitaInCasa } from '@/dati-sportivi/validazione/calendario';

type Dati = { versione: number; esito: EsitoCalendario };
type PartiteDelMese = { squadraId: number; mese: Mese; partite: PartitaInCasa[] };

export type CalendarioCasalingo =
  | { stato: 'caricamento' }
  | { stato: 'senza_squadra' }
  | { stato: 'errore'; messaggio: string }
  | {
      stato: 'pronto';
      squadra: { id: number; nome: string };
      mese: Mese;
      // le partite del mese mostrato; vuoto mentre il mese si carica
      partiteMese: PartitaInCasa[];
      meseInCaricamento: boolean;
      prossime: PartitaInCasa[];
    };

export function useCalendarioCasalingo(): CalendarioCasalingo & {
  vaiAlMese: (differenza: number) => void;
  riprova: () => void;
} {
  const versione = useVersioneSquadraCuore();
  const inPrimoPiano = useIsFocused();
  const [mese, impostaMese] = useState<Mese>(() => meseDi(new Date()));
  const [dati, impostaDati] = useState<Dati>();
  const [partiteMese, impostaPartiteMese] = useState<PartiteDelMese>();
  const [tentativo, impostaTentativo] = useState(0);
  const richiesta = useRef(0);
  const versioneCaricata = useRef<number | undefined>(undefined);
  // il mese mostrato, letto anche dalle richieste in corso (si aggiorna solo in vaiAlMese)
  const meseCorrente = useRef(mese);

  useEffect(() => {
    // già aggiornato e non in primo piano: niente da fare
    if (!inPrimoPiano && versioneCaricata.current === versione) return;

    const numero = (richiesta.current += 1);
    void ConsultazioneCalendarioControl.caricaCalendario(meseCorrente.current).then((esito) => {
      if (numero !== richiesta.current) return;
      versioneCaricata.current = versione;
      impostaDati({ versione, esito });
      impostaPartiteMese(
        esito.stato === 'pronto'
          ? { squadraId: esito.squadra.id, mese: esito.mese, partite: esito.partiteMese }
          : undefined,
      );
    });
  }, [versione, inPrimoPiano, tentativo]);

  const vaiAlMese = useCallback((differenza: number) => {
    const nuovo = spostaMese(meseCorrente.current, differenza);
    impostaMese(nuovo);
    meseCorrente.current = nuovo;

    const numero = (richiesta.current += 1);
    impostaPartiteMese((attuali) => (attuali ? { ...attuali, mese: nuovo, partite: [] } : attuali));
    impostaDati((attuali) => {
      if (attuali?.esito.stato !== 'pronto') return attuali;
      const squadraId = attuali.esito.squadra.id;
      void ConsultazioneCalendarioControl.caricaMese(squadraId, nuovo).then((esito) => {
        if (numero !== richiesta.current) return;
        impostaPartiteMese({ squadraId, mese: nuovo, partite: esito.ok ? esito.partite : [] });
      });
      return attuali;
    });
  }, []);

  const riprova = useCallback(() => {
    impostaDati(undefined);
    impostaTentativo((numero) => numero + 1);
  }, []);

  const azioni = { vaiAlMese, riprova };

  // dati di una squadra poi cambiata, oppure non ancora arrivati
  if (!dati || dati.versione !== versione) return { stato: 'caricamento', ...azioni };

  const { esito } = dati;
  if (esito.stato === 'senza_squadra') return { stato: 'senza_squadra', ...azioni };
  if (esito.stato === 'errore') return { stato: 'errore', messaggio: esito.messaggio, ...azioni };

  const caricate =
    partiteMese && partiteMese.squadraId === esito.squadra.id && stessoMese(partiteMese.mese, mese)
      ? partiteMese
      : undefined;
  return {
    stato: 'pronto',
    squadra: esito.squadra,
    mese,
    partiteMese: caricate?.partite ?? [],
    meseInCaricamento: !caricate,
    prossime: esito.prossime,
    ...azioni,
  };
}
