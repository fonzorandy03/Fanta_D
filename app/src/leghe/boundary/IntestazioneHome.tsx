// Intestazione della Home (mockup FD-MU-6): logo e campanella, saluto, titolo
// con il pallone, prossima partita in casa della squadra del cuore e posizione
// in classifica. La sfumatura è quella di Intestazione (components/ui).
// La prossima partita viene dal calendario delle partite casalinghe (US_FD_09).
import { SymbolView } from 'expo-symbols';
import { Link } from 'expo-router';
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import type { CalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import type { Sezione } from '@/leghe/control/DashboardHomeControl';
import { MESSAGGI_HOME } from '@/leghe/validazione/dashboardHome';

import { etichettaProssimaPartita, formattaPosizione } from './formattazioneHome';
import { BIANCO_VELATO, LINEA_INTESTAZIONE, stiliHome as stili } from './home.stili';

type Proprieta = {
  nomeUtente?: string;
  calendario: CalendarioCasalingo;
  /** undefined mentre si carica; null senza lega attiva o senza giornate pubblicate. */
  posizione: Sezione<number | null> | null | undefined;
  onRiprova: () => void;
};

export function IntestazioneHome({ nomeUtente, calendario, posizione, onRiprova }: Proprieta) {
  const tema = useTheme();
  const sfumatura = `linear-gradient(165deg, ${tema.intestazioneDa} 0%, ${tema.intestazioneA} 85%)`;
  const sfondo = {
    backgroundColor: tema.intestazioneA,
    ...(Platform.OS === 'web' ? { backgroundImage: sfumatura } : { experimental_backgroundImage: sfumatura }),
  } as ViewStyle;
  const bianco = { color: tema.testoSuIntestazione };

  return (
    <View style={[stili.intestazione, sfondo]}>
      <SafeAreaView edges={['top', 'left', 'right']} style={stili.intestazioneInterna}>
        <View style={stili.rigaLogo}>
          <Image
            accessibilityLabel="FantaD"
            accessibilityRole="image"
            source={require('../../../assets/images/logo-fantad-bianco.png')}
            style={immagini.logo}
          />
          {/* le notifiche non hanno ancora una schermata: la campanella non si preme */}
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={[stili.campanella, { backgroundColor: BIANCO_VELATO }]}>
            <SymbolView
              name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
              tintColor={tema.testoSuIntestazione}
              size={20}
              weight="medium"
              accessible={false}
            />
          </View>
        </View>

        <View style={stili.rigaTitolo}>
          <View style={stili.titoli}>
            <Text style={[stili.saluto, bianco]}>{nomeUtente ? `Ciao, ${nomeUtente}` : 'Ciao'}</Text>
            <Text accessibilityRole="header" style={[stili.titoloHome, bianco]}>
              Il fantacalcio della Serie D
            </Text>
          </View>
          <Image
            testID="spazio-pallone"
            accessible={false}
            importantForAccessibility="no"
            source={require('../../../assets/images/pallone-home.png')}
            style={immagini.pallone}
          />
        </View>

        <View style={[stili.linea, { backgroundColor: LINEA_INTESTAZIONE }]} />

        <ProssimaPartita calendario={calendario} posizione={posizione} onRiprova={onRiprova} />
      </SafeAreaView>
    </View>
  );
}

function ProssimaPartita({ calendario, posizione, onRiprova }: Omit<Proprieta, 'nomeUtente'>) {
  const tema = useTheme();
  const bianco = { color: tema.testoSuIntestazione };
  const partita = calendario.stato === 'pronto' ? calendario.prossime[0] : undefined;

  function contenuto() {
    if (calendario.stato === 'caricamento') {
      return <ActivityIndicator color={tema.testoSuIntestazione} accessibilityLabel="Caricamento prossima partita" />;
    }
    if (calendario.stato === 'errore') {
      return (
        <View style={stili.titoli}>
          <Text style={[stili.testoIntestazione, bianco]}>{calendario.messaggio}</Text>
          <Pressable accessibilityRole="button" onPress={onRiprova}>
            <Text style={[stili.riprovaIntestazione, bianco]}>Riprova</Text>
          </Pressable>
        </View>
      );
    }
    if (calendario.stato === 'senza_squadra') {
      return (
        <Link href="/squadra-cuore" asChild>
          <Pressable accessibilityRole="link">
            <Text style={[stili.squadra, bianco]}>{MESSAGGI_HOME.scegliSquadra} ›</Text>
          </Pressable>
        </Link>
      );
    }
    if (!partita) {
      return <Text style={[stili.testoIntestazione, bianco]}>{MESSAGGI_HOME.nessunaPartita}</Text>;
    }
    return (
      <View
        accessible
        accessibilityLabel={`${calendario.squadra.nome} contro ${partita.avversaria}`}
        style={stili.partita}>
        <View style={[stili.pallino, { backgroundColor: tema.accento }]} />
        <Text style={[stili.squadra, bianco]}>{calendario.squadra.nome}</Text>
        <Text style={[stili.vs, { color: tema.sottotitoloIntestazione }]}>VS</Text>
        <Text style={[stili.squadra, bianco]}>{partita.avversaria}</Text>
      </View>
    );
  }

  return (
    <View testID="prossima-partita-in-casa">
      <Text style={[stili.etichetta, { color: tema.accento }]}>
        {etichettaProssimaPartita(partita?.dataOra)}
      </Text>
      <View style={stili.rigaPartita}>
        <View style={stili.partita}>{contenuto()}</View>
        <Posizione posizione={posizione} />
      </View>
    </View>
  );
}

function Posizione({ posizione }: { posizione: Proprieta['posizione'] }) {
  const tema = useTheme();
  const bianco = { color: tema.testoSuIntestazione };
  if (posizione === undefined) {
    return <ActivityIndicator color={tema.testoSuIntestazione} accessibilityLabel="Caricamento posizione" />;
  }
  // senza lega attiva, prima della prima pubblicazione o se la lettura non riesce: "–"
  const valore = posizione?.stato === 'pronta' ? posizione.dati : null;
  return (
    <View
      accessible
      accessibilityLabel={valore === null ? 'Posizione in classifica non disponibile' : `${valore}° in classifica`}
      style={stili.posizione}>
      <Text style={[stili.numeroGrande, bianco]}>{formattaPosizione(valore)}</Text>
      <Text style={[stili.etichettaPosizione, bianco]}>Classifica</Text>
    </View>
  );
}

// Immagini ritagliate dal mockup FD-MU-6, a 1x e 2x: le misure sono in punti.
const immagini = StyleSheet.create({
  logo: { width: 115, height: 37 },
  pallone: { width: 82, height: 91 },
});
