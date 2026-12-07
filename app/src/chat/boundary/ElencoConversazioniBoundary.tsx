import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { GestioneChatControl } from '@/chat/control/GestioneChatControl';
import type { Conversazione } from '@/chat/dao/chatDao';
import { Avatar, inizialeDi, CampoTesto, MessaggioErrore, PulsantePrincipale, PulsanteSecondario, RiquadroInfo,
  Scheda, Schermata } from '@/components/ui';
import { Spacing, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
type Proprieta = { onApri: (id: string) => void; onIndietro: () => void };

export default function ElencoConversazioniBoundary({ onApri, onIndietro }: Proprieta) {
  const tema = useTheme();
  const [dialoghi, impostaDialoghi] = useState<Conversazione[]>([]);
  const [nome, impostaNome] = useState('');
  const [caricamento, impostaCaricamento] = useState(true);
  const [apertura, impostaApertura] = useState(false);
  const [erroreApertura, impostaErroreApertura] = useState<string>();
  const [erroreElenco, impostaErroreElenco] = useState<string>();
  const [pagina, impostaPagina] = useState(0);
  const [altre, impostaAltre] = useState(false);
  const richiesta = useRef(0);
  const inApertura = useRef(false);

  const carica = useCallback(async (numero: number) => {
    const corrente = ++richiesta.current;
    impostaCaricamento(true);
    impostaErroreElenco(undefined);
    const esito = await GestioneChatControl.elencoConversazioni(numero);
    if (corrente !== richiesta.current) return;
    impostaCaricamento(false);
    if (!esito.ok) {
      impostaErroreElenco(esito.errore);
      return;
    }
    impostaDialoghi((prima) => {
      if (!numero) return esito.dati.conversazioni;
      const presenti = new Set(prima.map(({ id }) => id));
      return [...prima, ...esito.dati.conversazioni.filter(({ id }) => !presenti.has(id))];
    });
    impostaPagina(numero);
    impostaAltre(esito.dati.altre);
  }, []);

  useFocusEffect(useCallback(() => {
    void carica(0);
    return () => { richiesta.current++; };
  }, [carica]));

  async function apri() {
    if (inApertura.current) return;
    inApertura.current = true;
    const schermo = richiesta.current;
    impostaApertura(true);
    impostaErroreApertura(undefined);
    const esito = await GestioneChatControl.apriConversazione(nome);
    inApertura.current = false;
    impostaApertura(false);
    if (schermo !== richiesta.current) return;
    if (!esito.ok) impostaErroreApertura(esito.errore);
    else {
      impostaNome('');
      onApri(esito.dati);
    }
  }

  return (
    <Schermata titolo="Chat" onIndietro={onIndietro}>
      <Scheda style={stili.scheda}>
        <Text accessibilityRole="header" style={[Tipografia.corpoForte, { color: tema.testoForte }]}>Nuova conversazione</Text>
        <CampoTesto etichetta="Nome utente" autoCapitalize="none" autoCorrect={false} value={nome}
          editable={!apertura} onChangeText={(testo) => { impostaNome(testo); impostaErroreApertura(undefined); }}
          errore={erroreApertura} />
        <PulsantePrincipale etichetta="Apri chat" icona="posta" caricamento={apertura} onPress={() => void apri()} />
      </Scheda>

      {dialoghi.map((dialogo) => (
        <Scheda key={dialogo.id} style={stili.dialogo}>
          <Avatar testo={inizialeDi(dialogo.nomeUtente)} />
          <View style={stili.dettagli}>
            <Text style={[Tipografia.corpoForte, { color: tema.testoForte }]}>{dialogo.nomeUtente}</Text>
            <Text style={[Tipografia.piccolo, { color: tema.testoDebole }]}>
              {formatoData.format(new Date(dialogo.dataAggiornamento))}
            </Text>
          </View>
          <PulsanteSecondario etichetta="Apri" accessibilityLabel={'Apri chat con ' + dialogo.nomeUtente}
            compatto onPress={() => onApri(dialogo.id)} />
        </Scheda>
      ))}
      {!caricamento && !erroreElenco && dialoghi.length === 0 && <RiquadroInfo>Nessuna conversazione.</RiquadroInfo>}
      {caricamento && <ActivityIndicator accessibilityLabel="Caricamento conversazioni" />}
      {erroreElenco && (
        <>
          <MessaggioErrore testo={erroreElenco} />
          <PulsanteSecondario etichetta="Riprova" onPress={() => void carica(0)} />
        </>
      )}
      {altre && !caricamento && !erroreElenco && (
        <PulsanteSecondario etichetta="Carica altre conversazioni" onPress={() => void carica(pagina + 1)} />
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  scheda: { padding: Spacing.four, gap: Spacing.three },
  dialogo: { flexDirection: 'row', alignItems: 'center', padding: Spacing.three, gap: Spacing.three },
  dettagli: { flex: 1, gap: Spacing.one },
});
