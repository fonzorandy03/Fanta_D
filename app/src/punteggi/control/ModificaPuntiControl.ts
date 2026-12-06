import type { ClassificaDiLega, RigaConsultata } from '@/punteggi/dao/classificaDao';
import { modificaPunti } from '@/punteggi/dao/modificaPuntiDao';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';
import {
  esitoErroreModifica,
  messaggioConfermaModifica,
  validaPunti,
} from '@/punteggi/validazione/modificaPunti';

export type EsitoModificaPunti =
  | { ok: true; classifica: ClassificaDiLega; conferma: string }
  // errore del campo (4.a, 4.b, 4.c) o errore generale del salvataggio (5.a)
  | { ok: false; erroreCampo?: string; errore?: string };

// Modifica manuale dei punti (UC-FD-08): controlla il valore (passo 4), lo
// salva e dà la classifica aggiornata con il messaggio di conferma (passi
// 5 e 6). Se il salvataggio non riesce punti e classifica restano quelli di
// prima e si può riprovare (5.a).
export const ModificaPuntiControl = {
  async modifica(idLega: string, riga: RigaConsultata, valore: string): Promise<EsitoModificaPunti> {
    const esito = validaPunti(valore);
    if (!esito.ok) return { ok: false, erroreCampo: esito.errore };

    try {
      const classifica = await modificaPunti(idLega, riga.utenteId, esito.punti);
      return {
        ok: true,
        classifica,
        conferma: messaggioConfermaModifica(riga.partecipante, formattaPunti(esito.punti)),
      };
    } catch (errore) {
      const { campo, generale } = esitoErroreModifica(errore);
      return { ok: false, erroreCampo: campo, errore: generale };
    }
  },
};
