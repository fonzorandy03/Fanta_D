// Form di modifica manuale dei punti (UC-FD-08, passi 2-5): un foglio dal
// basso, come quello della rimozione di un partecipante (FoglioConferma), con
// il campo "Punteggio totale" precompilato con i punti attuali. Chi lo usa lo
// monta solo quando c'è una riga da correggere, con key={riga.utenteId}: a ogni
// apertura riparte da zero.
import { useRef, useState } from 'react';
import { Platform } from 'react-native';

import { CampoTesto, FoglioConferma } from '@/components/ui';
import { ModificaPuntiControl } from '@/punteggi/control/ModificaPuntiControl';
import type { ClassificaDiLega, RigaConsultata } from '@/punteggi/dao/classificaDao';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';

type Proprieta = {
  idLega: string;
  riga: RigaConsultata;
  // passo 5-6: i punti sono salvati; arrivano la classifica aggiornata e la conferma
  onSalvata: (classifica: ClassificaDiLega, conferma: string) => void;
  onAnnulla: () => void;
};

export function FoglioModificaPunti({ idLega, riga, onSalvata, onAnnulla }: Proprieta) {
  const [valore, impostaValore] = useState(formattaPunti(riga.puntiTotali));
  const [erroreCampo, impostaErroreCampo] = useState<string>();
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  async function salva() {
    if (invioInCorso.current) return;

    invioInCorso.current = true;
    impostaInvio(true);
    impostaErroreCampo(undefined);
    impostaErrore(undefined);
    try {
      const esito = await ModificaPuntiControl.modifica(idLega, riga, valore);
      if (esito.ok) onSalvata(esito.classifica, esito.conferma);
      else {
        impostaErroreCampo(esito.erroreCampo);
        impostaErrore(esito.errore);
      }
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <FoglioConferma
      visibile
      titolo="Modifica manuale dei punti"
      testo={`Fanta-Allenatore: ${riga.partecipante}`}
      etichettaConferma={errore ? 'Riprova' : 'Salva'}
      onConferma={salva}
      onAnnulla={onAnnulla}
      caricamento={invio}
      errore={errore}>
      <CampoTesto
        etichetta="Punteggio totale"
        testID="modifica-punti-campo"
        value={valore}
        editable={!invio}
        errore={erroreCampo}
        keyboardType={Platform.select({ ios: 'numbers-and-punctuation', default: 'numeric' })}
        autoCorrect={false}
        selectTextOnFocus
        onChangeText={(testo) => {
          impostaValore(testo);
          impostaErroreCampo(undefined);
          impostaErrore(undefined);
        }}
        onSubmitEditing={salva}
      />
    </FoglioConferma>
  );
}
