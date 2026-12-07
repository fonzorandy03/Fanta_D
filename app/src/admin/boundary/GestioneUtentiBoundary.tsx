import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { GestioneUtentiControl } from '@/admin/control/GestioneUtentiControl';
import type { UtenteRegistrato } from '@/admin/dao/utentiDao';
import { MessaggioErrore, PulsanteSecondario, RiquadroInfo, Scheda, Schermata } from '@/components/ui';
import { Spacing, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' });

export default function GestioneUtentiBoundary() {
  const tema = useTheme();
  const [utenti, impostaUtenti] = useState<UtenteRegistrato[]>();
  const [richiesta, impostaRichiesta] = useState({ pagina: 0 });
  const [altre, impostaAltre] = useState(false);
  const [caricamento, impostaCaricamento] = useState(true);
  const [errore, impostaErrore] = useState<string>();
  const richiestaInCorso = useRef(true);

  useEffect(() => {
    let attivo = true;
    void GestioneUtentiControl.elencoUtenti(richiesta.pagina).then((esito) => {
      if (!attivo) return;
      richiestaInCorso.current = false;
      impostaCaricamento(false);

      if (!esito.ok) {
        impostaErrore(esito.errore);
        return;
      }

      impostaUtenti((precedenti) => {
        if (richiesta.pagina === 0 || !precedenti) return esito.dati.utenti;
        const idPresenti = new Set(precedenti.map((utente) => utente.id));
        return [...precedenti, ...esito.dati.utenti.filter((utente) => !idPresenti.has(utente.id))];
      });
      impostaAltre(esito.dati.altre);
    });
    return () => { attivo = false; };
  }, [richiesta]);

  function carica(pagina: number) {
    if (richiestaInCorso.current) return;
    richiestaInCorso.current = true;
    impostaErrore(undefined);
    impostaCaricamento(true);
    impostaRichiesta({ pagina });
  }

  return (
    <Schermata titolo="Utenti" soprattitolo="Amministrazione">
      {utenti?.length === 0 && <RiquadroInfo>Nessun utente registrato.</RiquadroInfo>}
      {!!utenti?.length && (
        <Scheda>
          {utenti.map((utente, indice) => (
            <View key={utente.id} style={[
              stili.riga,
              indice > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tema.bordo },
            ]}>
              <Text style={[Tipografia.corpoForte, { color: tema.testoForte }]}>{utente.nomeUtente}</Text>
              <Text style={[Tipografia.corpo, { color: tema.testoDebole }]}>
                {utente.tipoAccount === 'amministratore' ? 'Amministratore' : 'Utente standard'}
              </Text>
              <Text style={[Tipografia.corpo, { color: tema.testoDebole }]}>
                Registrazione: {formatoData.format(new Date(utente.dataRegistrazione))}
              </Text>
            </View>
          ))}
        </Scheda>
      )}
      {caricamento && <ActivityIndicator accessibilityLabel="Caricamento utenti" />}
      {errore && (
        <>
          <MessaggioErrore testo={errore} />
          <PulsanteSecondario etichetta="Riprova" tono="blu" onPress={() => carica(richiesta.pagina)} />
        </>
      )}
      {altre && !caricamento && !errore && (
        <PulsanteSecondario etichetta="Carica altri utenti" tono="blu" onPress={() => carica(richiesta.pagina + 1)} />
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  riga: { padding: Spacing.three, gap: Spacing.one },
});
