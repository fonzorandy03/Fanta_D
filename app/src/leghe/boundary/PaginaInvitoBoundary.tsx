// PaginaInvitoBoundary (RAD), mockup FD-MU-10: il Fanta-Allenatore invitato vede i
// dettagli della lega e accetta o rifiuta l'invito (UC-FD-05 passi 5-8, 7.a, 6.a1).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ACCESSO_INVITO_RICHIESTO,
  GestioneInvitoControl,
  RISPOSTA_INVITO_FALLITA,
} from '@/leghe/control/GestioneInvitoControl';
import type { DettagliInvito } from '@/leghe/dao/invitoDao';

const MESSAGGIO_ACCETTATO = 'Richiesta in attesa di approvazione.';
const MESSAGGIO_RIFIUTATO = 'Invito rifiutato.';

type Stato =
  | { fase: 'caricamento' }
  | { fase: 'dati'; invito: DettagliInvito }
  | { fase: 'messaggio'; testo: string };

/** Iniziali della prima e dell'ultima parola: "Lega degli amici" → "LA". */
function iniziali(nomeLega: string): string {
  const parole = nomeLega.split(/[\s'’]+/).filter(Boolean);
  const prima = parole[0]?.[0] ?? '';
  const ultima = parole.length > 1 ? parole[parole.length - 1][0] : '';
  return (prima + ultima).toUpperCase();
}

function Dettaglio({ icona, titolo, valore, ultimo = false }: {
  icona: SymbolViewProps['name'];
  titolo: string;
  valore: string;
  ultimo?: boolean;
}) {
  return (
    <View style={[stili.riga, !ultimo && stili.rigaSeparata]}>
      <SymbolView name={icona} size={24} tintColor="#60646C" style={stili.icona} />
      <View style={stili.rigaTesti}>
        <Text style={stili.rigaTitolo}>{titolo}</Text>
        <Text style={stili.rigaValore}>{valore}</Text>
      </View>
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
    void GestioneInvitoControl.leggiInvito(idInvito).then((esito) => {
      if (!attiva) return;
      impostaStato(esito.ok ? { fase: 'dati', invito: esito.dati } : { fase: 'messaggio', testo: esito.errore });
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

    const esito = await GestioneInvitoControl.rispondiInvito(idInvito, accetta);

    invioInCorso.current = false;
    impostaInvio(false);
    if (esito.ok) {
      impostaStato({ fase: 'messaggio', testo: accetta ? MESSAGGIO_ACCETTATO : MESSAGGIO_RIFIUTATO });
    } else if (esito.errore === RISPOSTA_INVITO_FALLITA) {
      impostaErroreRisposta(true); // si resta sui dettagli per riprovare
    } else {
      impostaStato({ fase: 'messaggio', testo: esito.errore });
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
        {stato.testo === ACCESSO_INVITO_RICHIESTO && (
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
        <View style={stili.avatar} accessible={false}>
          {/* metà arancione in diagonale: un quadrato ruotato e ritagliato, senza gradienti */}
          <View style={stili.metaArancione} />
          <View style={stili.cerchio}>
            <Text style={stili.iniziali}>{iniziali(invito.nomeLega)}</Text>
          </View>
        </View>
        <Text style={stili.invitante}>{invito.presidente} ti ha invitato a partecipare a</Text>
        <Text style={stili.nomeLega}>{invito.nomeLega}</Text>
      </View>

      <View style={stili.scheda}>
        <Dettaglio
          icona={{ ios: 'person', android: 'person', web: 'person' }}
          titolo="Presidente di Lega"
          valore={invito.presidente}
        />
        <Dettaglio
          icona={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
          titolo="Girone di riferimento"
          valore={invito.girone}
        />
        <Dettaglio
          icona={{ ios: 'list.clipboard', android: 'assignment', web: 'assignment' }}
          titolo="Regolamento"
          valore="Bonus/Malus"
        />
        <Dettaglio
          icona={{ ios: 'person.2', android: 'group', web: 'group' }}
          titolo="Partecipanti"
          valore={`${invito.partecipanti} ${invito.partecipanti === 1 ? 'Fanta-Allenatore' : 'Fanta-Allenatori'}`}
          ultimo
        />
      </View>

      <View style={stili.piede}>
        {erroreRisposta && (
          <Text testID="invito-errore" accessibilityRole="alert" style={stili.testoErrore}>
            {RISPOSTA_INVITO_FALLITA}
          </Text>
        )}
        <Pressable
          testID="invito-accetta"
          accessibilityRole="button"
          accessibilityLabel="Accetta invito"
          accessibilityState={{ disabled: invio, busy: invio }}
          disabled={invio}
          onPress={() => invia(true)}
          style={({ pressed }) => [stili.pulsante, pressed && stili.premuto]}>
          <SymbolView
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={20}
            weight="bold"
            tintColor="#FFFFFF"
          />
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

const LATO_AVATAR = 76;

const stili = StyleSheet.create({
  schermata: { flex: 1, backgroundColor: '#F4F6F9' },
  intestazione: {
    padding: 20,
    backgroundColor: '#15436F',
    experimental_backgroundImage: 'linear-gradient(135deg, #1C568C, #0F3054)',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  titolo: { color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20 },
  messaggio: { color: '#2E323B', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  contenuto: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 600, padding: 20, gap: 20 },
  testata: { alignItems: 'center', gap: 8, paddingTop: 16 },
  avatar: {
    width: LATO_AVATAR,
    height: LATO_AVATAR,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#1F5F99',
  },
  // centrato nell'angolo in basso a destra e ruotato di 45°: copre la metà sotto la diagonale
  metaArancione: {
    position: 'absolute',
    width: LATO_AVATAR * Math.SQRT2,
    height: LATO_AVATAR * Math.SQRT2,
    left: LATO_AVATAR * (1 - Math.SQRT1_2),
    top: LATO_AVATAR * (1 - Math.SQRT1_2),
    backgroundColor: '#F58220',
    transform: [{ rotate: '45deg' }],
  },
  cerchio: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  iniziali: { color: '#1F5F99', fontSize: 16, lineHeight: 20, fontWeight: '800' },
  invitante: { color: '#60646C', fontSize: 15, lineHeight: 20, textAlign: 'center' },
  nomeLega: { color: '#2E323B', fontSize: 26, lineHeight: 32, fontWeight: '800', textAlign: 'center' },
  scheda: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE1E8',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  rigaSeparata: { borderBottomWidth: 1, borderBottomColor: '#DCE1E8' },
  icona: { width: 24, height: 24 },
  rigaTesti: { flex: 1, gap: 2 },
  rigaTitolo: { color: '#2E323B', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  rigaValore: { color: '#60646C', fontSize: 14, lineHeight: 20 },
  piede: { marginTop: 'auto', gap: 12 },
  testoErrore: { color: '#B3261E', fontSize: 13, lineHeight: 18 },
  pulsante: {
    flexDirection: 'row',
    gap: 8,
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
