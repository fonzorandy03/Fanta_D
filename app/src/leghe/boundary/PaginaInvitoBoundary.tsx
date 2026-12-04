// PaginaInvitoBoundary (RAD), mockup FD-MU-10: il Fanta-Allenatore invitato vede i
// dettagli della lega e accetta o rifiuta l'invito (UC-FD-05 passi 5-8, 7.a, 6.a1).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  leggiInvito,
  MESSAGGIO_ERRORE_TECNICO,
  MESSAGGIO_INVITO_NON_VALIDO,
  rispondiInvito,
  type DettagliInvito,
  type Fallimento,
} from '@/leghe/api/invitoApi';

const MESSAGGIO_ACCEDI = "Accedi per vedere l'invito, poi riapri il link.";
const MESSAGGIO_ACCETTATO = 'Richiesta in attesa di approvazione.';
const MESSAGGIO_RIFIUTATO = 'Invito rifiutato.';

const MESSAGGI_FALLIMENTO: Record<Fallimento, string> = {
  non_valido: MESSAGGIO_INVITO_NON_VALIDO,
  non_autenticato: MESSAGGIO_ACCEDI,
  errore: MESSAGGIO_ERRORE_TECNICO,
};

type Stato =
  | { fase: 'caricamento' }
  | { fase: 'dati'; invito: DettagliInvito }
  | { fase: 'messaggio'; testo: string; accedi?: boolean };

function statoDiFallimento(motivo: Fallimento): Stato {
  return { fase: 'messaggio', testo: MESSAGGI_FALLIMENTO[motivo], accedi: motivo === 'non_autenticato' };
}

function Dettaglio({ titolo, valore }: { titolo: string; valore: string }) {
  return (
    <View style={stili.riga}>
      <Text style={stili.rigaTitolo}>{titolo}</Text>
      <Text style={stili.rigaValore}>{valore}</Text>
    </View>
  );
}

function ContenutoInvito({ idInvito }: { idInvito: string }) {
  const router = useRouter();
  const [stato, impostaStato] = useState<Stato>({ fase: 'caricamento' });
  const [erroreRisposta, impostaErroreRisposta] = useState(false);
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  useEffect(() => {
    let attiva = true;
    void leggiInvito(idInvito).then((esito) => {
      if (!attiva) return;
      impostaStato(
        esito.ok ? { fase: 'dati', invito: esito.invito } : statoDiFallimento(esito.motivo),
      );
    });
    return () => {
      attiva = false;
    };
  }, [idInvito]);

  async function invia(accetta: boolean) {
    if (invioInCorso.current) return;
    invioInCorso.current = true;
    impostaInvio(true);
    impostaErroreRisposta(false);

    const esito = await rispondiInvito(idInvito, accetta);

    invioInCorso.current = false;
    impostaInvio(false);
    if (esito.ok) {
      impostaStato({ fase: 'messaggio', testo: accetta ? MESSAGGIO_ACCETTATO : MESSAGGIO_RIFIUTATO });
    } else if (esito.motivo === 'errore') {
      impostaErroreRisposta(true); // si resta sui dettagli per riprovare
    } else {
      impostaStato(statoDiFallimento(esito.motivo));
    }
  }

  if (stato.fase === 'caricamento') {
    return (
      <View style={stili.centro}>
        <ActivityIndicator accessibilityLabel="Caricamento dell'invito" />
      </View>
    );
  }

  if (stato.fase === 'messaggio') {
    return (
      <View style={stili.centro}>
        <Text testID="invito-messaggio" accessibilityRole="alert" style={stili.messaggio}>
          {stato.testo}
        </Text>
        {stato.accedi && (
          <Pressable
            testID="invito-accedi"
            accessibilityRole="button"
            onPress={() => router.push('/login')}
            style={stili.pulsante}>
            <Text style={stili.testoPulsante}>Accedi</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const { invito } = stato;
  return (
    <ScrollView style={stili.schermata} contentContainerStyle={stili.contenuto}>
      <View style={stili.testata}>
        <Text style={stili.invitante}>{invito.presidente} ti ha invitato a partecipare a</Text>
        <Text style={stili.nomeLega}>{invito.nome_lega}</Text>
      </View>

      <View style={stili.scheda}>
        <Dettaglio titolo="Presidente di Lega" valore={invito.presidente} />
        <Dettaglio titolo="Girone di riferimento" valore={invito.girone} />
        <Dettaglio
          titolo="Regolamento"
          valore={`Bonus gol: ${invito.bonus_gol}\nMalus ammonizione: ${invito.malus_ammonizione}\nBonus pronostico esatto: ${invito.bonus_pronostico_esatto}`}
        />
        <Dettaglio
          titolo="Partecipanti"
          valore={`${invito.partecipanti} ${invito.partecipanti === 1 ? 'Fanta-Allenatore' : 'Fanta-Allenatori'}`}
        />
      </View>

      <View style={stili.piede}>
        {erroreRisposta && (
          <Text testID="invito-errore" accessibilityRole="alert" style={stili.testoErrore}>
            {MESSAGGIO_ERRORE_TECNICO}
          </Text>
        )}
        <Pressable
          testID="invito-accetta"
          accessibilityRole="button"
          accessibilityState={{ disabled: invio, busy: invio }}
          disabled={invio}
          onPress={() => invia(true)}
          style={({ pressed }) => [stili.pulsante, pressed && stili.premuto]}>
          <Text style={stili.testoPulsante}>Accetta invito</Text>
        </Pressable>
        <Pressable
          testID="invito-rifiuta"
          accessibilityRole="button"
          accessibilityState={{ disabled: invio, busy: invio }}
          disabled={invio}
          onPress={() => invia(false)}
          style={({ pressed }) => [stili.pulsanteSecondario, pressed && stili.premuto]}>
          <Text style={stili.testoPulsanteSecondario}>Rifiuta</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

export default function PaginaInvitoBoundary() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <View style={stili.intestazione}>
        <Text accessibilityRole="header" style={stili.titolo}>
          Invito a una lega
        </Text>
      </View>
      {/* un altro link aperto sulla stessa schermata riparte da zero */}
      <ContenutoInvito key={id} idInvito={id} />
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  intestazione: {
    padding: 20,
    backgroundColor: '#1F5F99',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  titolo: { color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20 },
  messaggio: { color: '#2E323B', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  contenuto: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 600, padding: 20, gap: 20 },
  testata: { alignItems: 'center', gap: 8 },
  invitante: { color: '#60646C', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  nomeLega: { color: '#2E323B', fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center' },
  scheda: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  riga: { paddingVertical: 12, gap: 2 },
  rigaTitolo: { color: '#2E323B', fontSize: 14, lineHeight: 20, fontWeight: '700' },
  rigaValore: { color: '#60646C', fontSize: 14, lineHeight: 20 },
  piede: { marginTop: 'auto', gap: 8 },
  testoErrore: { color: '#B3261E', fontSize: 13, lineHeight: 18 },
  pulsante: {
    minHeight: 52,
    minWidth: 160,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#1F5F99',
  },
  testoPulsante: { color: '#FFFFFF', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  pulsanteSecondario: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE1E8',
  },
  testoPulsanteSecondario: { color: '#2E323B', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  premuto: { opacity: 0.85 },
});
