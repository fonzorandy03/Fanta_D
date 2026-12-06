import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { GestioneUtentiControl } from '@/admin/control/GestioneUtentiControl';
import type { UtenteRegistrato } from '@/admin/dao/utentiDao';
import { FoglioConferma, MessaggioErrore, PulsanteSecondario, RiquadroInfo, Scheda, Schermata } from '@/components/ui';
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
  const eliminazioneInCorso = useRef(false);
  const [selezionato, impostaSelezionato] = useState<UtenteRegistrato>();
  const [eliminazione, impostaEliminazione] = useState(false);
  const [erroreEliminazione, impostaErroreEliminazione] = useState<string>();
  const [utenteEliminato, impostaUtenteEliminato] = useState(false);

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
    if (richiestaInCorso.current || eliminazioneInCorso.current) return;
    richiestaInCorso.current = true;
    impostaErrore(undefined);
    impostaCaricamento(true);
    impostaRichiesta({ pagina });
  }

  function annullaEliminazione() {
    if (eliminazioneInCorso.current) return;
    impostaSelezionato(undefined);
    impostaErroreEliminazione(undefined);
  }

  async function confermaEliminazione() {
    if (!selezionato || richiestaInCorso.current || eliminazioneInCorso.current) return;
    eliminazioneInCorso.current = true;
    impostaEliminazione(true);
    impostaErroreEliminazione(undefined);

    const esito = await GestioneUtentiControl.eliminaUtente(selezionato.id);
    eliminazioneInCorso.current = false;
    impostaEliminazione(false);
    if (!esito.ok) {
      impostaErroreEliminazione(esito.errore);
      return;
    }

    impostaUtenti((precedenti) => precedenti?.filter((utente) => utente.id !== selezionato.id));
    impostaSelezionato(undefined);
    impostaUtenteEliminato(true);
    carica(0);
  }

  return (
    <Schermata titolo="Utenti" soprattitolo="Amministrazione">
      {utenteEliminato && <RiquadroInfo>Utente eliminato.</RiquadroInfo>}
      {utenti?.length === 0 && !caricamento && !errore && <RiquadroInfo>Nessun utente registrato.</RiquadroInfo>}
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
              <PulsanteSecondario
                accessibilityLabel={'Elimina utente ' + utente.nomeUtente}
                compatto
                disabilitato={caricamento || eliminazione}
                etichetta="Elimina utente"
                onPress={() => {
                  if (richiestaInCorso.current || eliminazioneInCorso.current) return;
                  impostaUtenteEliminato(false);
                  impostaSelezionato(utente);
                }}
                tono="pericolo"
              />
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
      {selezionato && (
        <FoglioConferma
          visibile
          titolo={'Eliminare ' + selezionato.nomeUtente + '?'}
          testo="L’account e i dati collegati saranno eliminati definitivamente."
          etichettaConferma="Elimina utente"
          onConferma={() => void confermaEliminazione()}
          onAnnulla={annullaEliminazione}
          pericoloso
          caricamento={eliminazione}
          errore={erroreEliminazione}
        />
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  riga: { padding: Spacing.three, gap: Spacing.one },
});
