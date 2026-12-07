import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { GestioneSegnalazioniControl } from '@/admin/control/GestioneSegnalazioniControl';
import type { Segnalazione, StatoSegnalazione } from '@/admin/dao/segnalazioneDao';
import { MessaggioErrore, Pillola, PulsanteSecondario, RiquadroInfo, Scheda, Schermata } from '@/components/ui';
import { Spacing, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
const stati = {
  aperta: { testo: 'Aperta', tono: 'arancione' },
  in_lavorazione: { testo: 'In esame', tono: 'blu' },
  risolta: { testo: 'Risolta', tono: 'verde' },
} as const;

export default function GestioneSegnalazioniBoundary() {
  const tema = useTheme();
  const [segnalazioni, impostaSegnalazioni] = useState<Segnalazione[]>([]);
  const [richiesta, impostaRichiesta] = useState({ pagina: 0 });
  const [caricamento, impostaCaricamento] = useState(true);
  const [altre, impostaAltre] = useState(false);
  const [erroreElenco, impostaErroreElenco] = useState<string>();
  const [aggiornamento, impostaAggiornamento] = useState<string>();
  const [erroreStato, impostaErroreStato] = useState<{ id: string; messaggio: string }>();
  const occupato = useRef(true);

  useEffect(() => {
    let attivo = true;
    void GestioneSegnalazioniControl.elencoSegnalazioni(richiesta.pagina).then((esito) => {
      if (!attivo) return;
      impostaCaricamento(false);
      occupato.current = false;
      if (!esito.ok) {
        impostaErroreElenco(esito.errore);
        return;
      }
      impostaAltre(esito.dati.altre);
      impostaSegnalazioni((precedenti) => {
        if (richiesta.pagina === 0) return esito.dati.segnalazioni;
        const idPresenti = new Set(precedenti.map(({ id }) => id));
        return [...precedenti, ...esito.dati.segnalazioni.filter(({ id }) => !idPresenti.has(id))];
      });
    });
    return () => { attivo = false; };
  }, [richiesta]);

  function carica(pagina: number) {
    if (occupato.current) return;
    occupato.current = true;
    impostaErroreElenco(undefined);
    impostaErroreStato(undefined);
    impostaCaricamento(true);
    impostaRichiesta({ pagina });
  }

  async function cambiaStato(segnalazione: Segnalazione, stato: Exclude<StatoSegnalazione, 'aperta'>) {
    if (occupato.current) return;
    occupato.current = true;
    impostaAggiornamento(segnalazione.id);
    impostaErroreStato(undefined);
    const esito = await GestioneSegnalazioniControl.aggiornaStato(segnalazione.id, stato, segnalazione.stato);
    occupato.current = false;
    impostaAggiornamento(undefined);
    if (!esito.ok) {
      impostaErroreStato({ id: segnalazione.id, messaggio: esito.errore });
      return;
    }
    impostaSegnalazioni((elenco) => elenco.map((riga) => riga.id === segnalazione.id ? { ...riga, stato } : riga));
  }

  const azioniDisabilitate = caricamento || aggiornamento !== undefined;
  return (
    <Schermata titolo="Segnalazioni" soprattitolo="Amministrazione">
      {!caricamento && !erroreElenco && (
        <View style={stili.azioni}>
          <PulsanteSecondario etichetta="Ricarica elenco" onPress={() => carica(0)}
            compatto disabilitato={azioniDisabilitate} />
        </View>
      )}
      {!caricamento && !erroreElenco && segnalazioni.length === 0 && (
        <RiquadroInfo>Nessuna segnalazione ricevuta.</RiquadroInfo>
      )}
      {segnalazioni.map((segnalazione) => (
        <Scheda key={segnalazione.id} style={stili.scheda}>
          <View style={stili.intestazione}>
            <Pillola {...stati[segnalazione.stato]} />
            <Text style={[Tipografia.piccolo, { color: tema.testoDebole }]}>
              {formatoData.format(new Date(segnalazione.dataInvio))}
            </Text>
          </View>
          <Text selectable style={[Tipografia.corpo, { color: tema.testoForte }]}>{segnalazione.descrizione}</Text>
          {segnalazione.stato !== 'risolta' && (
            <View style={stili.azioni}>
              {segnalazione.stato === 'aperta' && (
                <PulsanteSecondario etichetta="Prendi in esame" compatto tono="blu"
                  disabilitato={azioniDisabilitate} onPress={() => void cambiaStato(segnalazione, 'in_lavorazione')} />
              )}
              <PulsanteSecondario etichetta="Segna come risolta" compatto icona="spunta"
                disabilitato={azioniDisabilitate} onPress={() => void cambiaStato(segnalazione, 'risolta')} />
            </View>
          )}
          {aggiornamento === segnalazione.id && <ActivityIndicator accessibilityLabel="Aggiornamento stato" />}
          {erroreStato?.id === segnalazione.id && <MessaggioErrore testo={erroreStato.messaggio} />}
        </Scheda>
      ))}
      {caricamento && <ActivityIndicator accessibilityLabel="Caricamento segnalazioni" />}
      {erroreElenco && (
        <>
          <MessaggioErrore testo={erroreElenco} />
          <PulsanteSecondario etichetta="Riprova" onPress={() => carica(richiesta.pagina)} />
        </>
      )}
      {altre && !caricamento && !erroreElenco && (
        <PulsanteSecondario etichetta="Carica altre segnalazioni" disabilitato={azioniDisabilitate}
          onPress={() => carica(richiesta.pagina + 1)} />
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  scheda: { padding: Spacing.four, gap: Spacing.three },
  intestazione: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  azioni: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
