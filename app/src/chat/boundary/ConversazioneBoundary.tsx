import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GestioneChatControl, LIMITE_MESSAGGIO, unisciMessaggi } from '@/chat/control/GestioneChatControl';
import type { Conversazione, Messaggio } from '@/chat/dao/chatDao';
import { Intestazione, MessaggioErrore, PulsantePrincipale, PulsanteSecondario, RiquadroInfo } from '@/components/ui';
import { MaxContentWidth, Raggi, Spacing, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' });
type Proprieta = { id: string; utenteId: string; onIndietro: () => void };

export default function ConversazioneBoundary({ id, utenteId, onIndietro }: Proprieta) {
  const tema = useTheme();
  const [dialogo, impostaDialogo] = useState<Conversazione>();
  const [messaggi, impostaMessaggi] = useState<Messaggio[]>([]);
  const [primaDi, impostaPrimaDi] = useState<number>();
  const [testo, impostaTesto] = useState('');
  const [invia, impostaInvia] = useState(false);
  const [caricamento, impostaCaricamento] = useState(true);
  const [caricaPrecedenti, impostaCaricaPrecedenti] = useState(false);
  const [connessionePersa, impostaConnessionePersa] = useState(false);
  const [errore, impostaErrore] = useState<string>();
  const [erroreInvio, impostaErroreInvio] = useState<string>();
  const [tentativo, impostaTentativo] = useState(0);
  const invioInCorso = useRef(false);
  const paginaInCorso = useRef(false);
  const generazione = useRef({ revisione: 0 });
  const invioDaRiprovare = useRef<{ testo: string; chiave: string }>(undefined);

  useEffect(() => {
    const ciclo = generazione.current;
    let attivo = true;
    let chiudi: (() => void) | undefined;
    let ricevuti: Messaggio[] = [];

    async function caricaRecenti() {
      const revisione = ++ciclo.revisione;
      ricevuti = [];
      impostaCaricamento(true);
      impostaErrore(undefined);
      const esito = await GestioneChatControl.leggiConversazione(id);
      if (!attivo || revisione !== generazione.current.revisione) return;
      if (!esito.ok || !esito.dati) {
        impostaDialogo(undefined);
        impostaMessaggi([]);
        impostaPrimaDi(undefined);
        impostaCaricamento(false);
        impostaErrore(esito.ok ? 'Questa chat non è disponibile.' : esito.errore);
        return;
      }

      impostaDialogo(esito.dati);
      const pagina = await GestioneChatControl.leggiMessaggi(id);
      if (!attivo || revisione !== generazione.current.revisione) return;
      impostaCaricamento(false);
      if (!pagina.ok) {
        impostaErrore(pagina.errore);
        return;
      }
      impostaMessaggi(unisciMessaggi(pagina.dati.messaggi, ricevuti));
      impostaPrimaDi(pagina.dati.altri ? pagina.dati.messaggi.at(-1)?.id : undefined);
      ricevuti = [];
    }

    void caricaRecenti();
    void GestioneChatControl.osservaMessaggi(id, (nuovo) => {
      if (!attivo) return;
      ricevuti = unisciMessaggi(ricevuti, [nuovo]).slice(0, 60);
      impostaMessaggi((prima) => unisciMessaggi(prima, [nuovo]));
    }, (connessa) => {
      if (!attivo) return;
      impostaConnessionePersa(!connessa);
      if (connessa) void caricaRecenti();
    }).then((annulla) => {
      if (attivo) chiudi = annulla;
      else annulla();
    }, () => { if (attivo) impostaConnessionePersa(true); });

    return () => {
      attivo = false;
      ciclo.revisione++;
      chiudi?.();
    };
  }, [id, tentativo]);

  async function precedenti() {
    if (primaDi === undefined || paginaInCorso.current || caricamento) return;
    const revisione = generazione.current.revisione;
    paginaInCorso.current = true;
    impostaCaricaPrecedenti(true);
    impostaErrore(undefined);
    const esito = await GestioneChatControl.leggiMessaggi(id, primaDi);
    paginaInCorso.current = false;
    impostaCaricaPrecedenti(false);
    if (revisione !== generazione.current.revisione) return;
    if (!esito.ok) {
      impostaErrore(esito.errore);
      return;
    }
    impostaMessaggi((prima) => unisciMessaggi(prima, esito.dati.messaggi));
    impostaPrimaDi(esito.dati.altri ? esito.dati.messaggi.at(-1)?.id : undefined);
  }

  async function spedizione() {
    if (invioInCorso.current || !dialogo) return;
    const contenuto = testo.trim();
    const precedente = invioDaRiprovare.current;
    const chiave = precedente?.testo === contenuto ? precedente.chiave
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2).padEnd(10, '0');
    invioDaRiprovare.current = { testo: contenuto, chiave };
    invioInCorso.current = true;
    impostaInvia(true);
    impostaErroreInvio(undefined);
    const esito = await GestioneChatControl.inviaMessaggio(id, contenuto, chiave);
    invioInCorso.current = false;
    impostaInvia(false);
    if (!esito.ok) {
      impostaErroreInvio(esito.errore);
      return;
    }
    impostaMessaggi((prima) => unisciMessaggi(prima, [esito.dati]));
    impostaTesto('');
    invioDaRiprovare.current = undefined;
  }

  const lunghezza = Array.from(testo.trim()).length;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[stili.pagina, { backgroundColor: tema.sfondo }]}>
      <Intestazione titolo={dialogo?.nomeUtente ?? 'Chat'} soprattitolo={dialogo ? 'Chat' : undefined}
        onIndietro={onIndietro} />
      <View style={stili.contenuto}>
        {caricamento && <ActivityIndicator accessibilityLabel="Caricamento chat" />}
        {(errore || (dialogo && connessionePersa)) && (
          <View style={stili.avviso}>
            <MessaggioErrore testo={errore ?? 'Aggiornamenti in tempo reale interrotti.'} />
            <PulsanteSecondario etichetta="Riprova" compatto
              onPress={() => impostaTentativo((valore) => valore + 1)} />
          </View>
        )}
        {dialogo && (
          <>
            {!caricamento && !errore && messaggi.length === 0 && <RiquadroInfo>Nessun messaggio.</RiquadroInfo>}
            <FlatList
              inverted
              data={messaggi}
              keyExtractor={(elemento) => String(elemento.id)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={stili.messaggi}
              ListFooterComponent={primaDi === undefined ? undefined : (
                <PulsanteSecondario etichetta="Carica messaggi precedenti"
                  disabilitato={caricamento || caricaPrecedenti} onPress={() => void precedenti()} />
              )}
              renderItem={({ item }) => {
                const mio = item.autoreId === utenteId;
                return (
                  <View accessibilityLabel={(mio ? 'Tu: ' : dialogo.nomeUtente + ': ') + item.testo}
                    style={[stili.bolla, {
                      alignSelf: mio ? 'flex-end' : 'flex-start',
                      backgroundColor: mio ? tema.primarioChiaro : tema.superficie,
                      borderColor: tema.bordo,
                    }]}>
                    <Text selectable style={[Tipografia.corpo, { color: tema.testoForte }]}>{item.testo}</Text>
                    <Text style={[Tipografia.piccolo, { color: tema.testoDebole }]}>
                      {formatoData.format(new Date(item.dataInvio))}
                    </Text>
                  </View>
                );
              }}
            />
            <SafeAreaView edges={['bottom', 'left', 'right']} style={stili.modulo}>
              <TextInput accessibilityLabel="Messaggio" value={testo} editable={!invia} multiline
                placeholder="Scrivi un messaggio" placeholderTextColor={tema.testoDebole}
                onChangeText={(prossimo) => { impostaTesto(prossimo); impostaErroreInvio(undefined); }}
                style={[stili.input, { color: tema.testoForte, backgroundColor: tema.superficie,
                  borderColor: lunghezza > LIMITE_MESSAGGIO ? tema.danger : tema.bordo }]} />
              {erroreInvio && <MessaggioErrore testo={erroreInvio} />}
              <PulsantePrincipale etichetta="Invia" icona="posta" caricamento={invia}
                disabilitato={caricamento || lunghezza === 0 || lunghezza > LIMITE_MESSAGGIO}
                onPress={() => void spedizione()} />
            </SafeAreaView>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const stili = StyleSheet.create({
  pagina: { flex: 1 },
  contenuto: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three },
  avviso: { gap: Spacing.two },
  messaggi: { gap: Spacing.two, paddingVertical: Spacing.two },
  bolla: { maxWidth: '84%', borderWidth: 1, borderRadius: Raggi.grande, padding: Spacing.three, gap: Spacing.one },
  modulo: { gap: Spacing.two },
  input: { ...Tipografia.corpo, minHeight: 48, maxHeight: 116, padding: Spacing.three,
    borderWidth: 1, borderRadius: Raggi.medio, textAlignVertical: 'top' },
});
