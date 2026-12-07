import { Link, useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Schermata } from '@/components/ui';
import { ConsultazioneLegaControl, type LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

type Esito<T> = { ok: true; dati: T[] | null } | { ok: false; errore: string };

type Proprieta<T> = {
  titolo: string;
  sottotitolo?: string;
  soprattitolo?: string;
  notifiche?: boolean;
  /** Contenuto dentro l'intestazione, sotto i titoli (la partita in casa della Home). */
  nellIntestazione?: ReactNode;
  idLega?: string;
  /** Mostra il pulsante "Indietro" nell'intestazione. */
  onIndietro?: () => void;
  /** Lettura delle leghe da mostrare; senza, ConsultazioneLegaControl.consulta(idLega). */
  carica?: () => Promise<Esito<T>>;
  children: (leghe: T[]) => ReactNode;
};

// Le schermate della barra restano montate quando si cambia scheda: i dati si
// leggono di nuovo ogni volta che la schermata torna in primo piano.
export function LegheBoundary<T = LegaUtente>(proprieta: Proprieta<T>) {
  const attiva = useIsFocused();
  return attiva ? <ContenutoLeghe key={proprieta.idLega} {...proprieta} /> : null;
}

function ContenutoLeghe<T>({ titolo, sottotitolo, soprattitolo, nellIntestazione, idLega, carica, onIndietro, notifiche, children }: Proprieta<T>) {
  const [tentativo, impostaTentativo] = useState(0);
  const [esito, impostaEsito] = useState<Esito<T>>();

  useEffect(() => {
    let attivo = true;
    const lettura = carica
      ? carica()
      : (ConsultazioneLegaControl.consulta(idLega) as Promise<Esito<T>>);
    void lettura.then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => { attivo = false; };
    // carica è fissa per ogni schermata: la lettura riparte con idLega e con "Riprova"
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      onIndietro={onIndietro}
      notifiche={notifiche}
      nellIntestazione={nellIntestazione}>
      {contenuto()}
    </Schermata>
  );
}
