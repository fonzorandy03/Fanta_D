import { aggiornaListone, type RiepilogoListone } from '@/dati-sportivi/dao/listoneDao';
import {
  leggiListone,
  messaggioErroreListone,
  testoRiepilogo,
  type EsitoLetturaListone,
  type RigaListone,
} from '@/dati-sportivi/validazione/listone';

export type EsitoAggiornamentoListone =
  | { ok: true; riepilogo: RiepilogoListone; conferma: string }
  // erroreRiga: una riga del listone da correggere; errore: aggiornamento non riuscito
  | { ok: false; erroreRiga?: string; errore?: string };

// Aggiornamento del listone dei calciatori (US_FD_28, FD-RF-28). Il RAD non
// ha un caso d'uso: l'Amministratore incolla il listone ufficiale, il sistema
// lo controlla (prepara), chiede conferma e applica tutte le differenze in
// un'unica operazione (aggiorna). Se l'aggiornamento non riesce il listone
// resta quello di prima e si può riprovare.
export const AggiornamentoListoneControl = {
  prepara(testo: string): EsitoLetturaListone {
    return leggiListone(testo);
  },

  async aggiorna(righe: RigaListone[]): Promise<EsitoAggiornamentoListone> {
    try {
      const riepilogo = await aggiornaListone(righe);
      return {
        ok: true,
        riepilogo,
        conferma: testoRiepilogo(riepilogo.aggiunti, riepilogo.aggiornati, riepilogo.invariati),
      };
    } catch (errore) {
      const { messaggio, diRiga } = messaggioErroreListone(errore);
      return diRiga ? { ok: false, erroreRiga: messaggio } : { ok: false, errore: messaggio };
    }
  },
};
