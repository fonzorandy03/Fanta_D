import { Link, useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Schermata } from '@/components/ui';
import { ConsultazioneLegaControl, type EsitoLeghe, type LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

type Proprieta = {
  titolo: string;
  sottotitolo?: string;
  soprattitolo?: string;
  idLega?: string;
  /** Mostra il pulsante "Indietro" nell'intestazione. */
  onIndietro?: () => void;
  children: (leghe: LegaUtente[]) => ReactNode;
};

// Le schermate della barra restano montate quando si cambia scheda: i dati si
// leggono di nuovo ogni volta che la schermata torna in primo piano.
export function LegheBoundary(proprieta: Proprieta) {
  const attiva = useIsFocused();
  return attiva ? <ContenutoLeghe key={proprieta.idLega} {...proprieta} /> : null;
}

function ContenutoLeghe({ titolo, sottotitolo, soprattitolo, idLega, onIndietro, children }: Proprieta) {
  const [tentativo, impostaTentativo] = useState(0);
  const [esito, impostaEsito] = useState<EsitoLeghe>();

  useEffect(() => {
    let attivo = true;
    void ConsultazioneLegaControl.consulta(idLega).then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  function contenuto() {
    if (!esito) return <ActivityIndicator accessibilityLabel="Caricamento leghe" />;
    if (!esito.ok) {
      return (
        <>
          <ThemedText>{esito.errore}</ThemedText>
          <Pressable accessibilityRole="button" onPress={() => {
            impostaEsito(undefined);
            impostaTentativo((valore) => valore + 1);
          }}>
            <ThemedText type="link">Riprova</ThemedText>
          </Pressable>
        </>
      );
    }
    if (esito.dati === null) {
      return <Link href="/login"><ThemedText type="link">Accedi</ThemedText></Link>;
    }
    return children(esito.dati);
  }

  return (
    <Schermata
      titolo={titolo}
      sottotitolo={sottotitolo}
      soprattitolo={soprattitolo}
      onIndietro={onIndietro}>
      {contenuto()}
    </Schermata>
  );
}
