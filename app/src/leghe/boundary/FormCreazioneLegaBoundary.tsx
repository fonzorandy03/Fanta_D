// Modulo "Crea nuova lega" (mockup FD-MU-7): nome, regolamento e girone.
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Keyboard, Platform } from 'react-native';

import { CampoTesto, PulsantePrincipale, RiquadroInfo, Schermata } from '@/components/ui';
import { SelettoreGirone } from '@/leghe/boundary/SelettoreGirone';
import { SezioneRegolamento } from '@/leghe/boundary/SezioneRegolamento';
import { CreazioneLegaControl, MESSAGGIO_SALVATAGGIO } from '@/leghe/control/CreazioneLegaControl';
import { validaNomeLega } from '@/leghe/validazione/nomeLega';
import { REGOLAMENTO_PREDEFINITO, type ErroriRegolamento } from '@/leghe/validazione/regolamento';

function tornaAllaHome() {
  router.replace('/');
}

// UC-FD-01 passo 6: la pagina della nuova lega prende il posto del modulo
function apriLega(idLega: string) {
  router.replace({ pathname: '/lega/[idLega]', params: { idLega } });
}

// UC-FD-01 5.a1 e 5.a2: messaggio di errore, poi la home
function segnalaSalvataggioNonRiuscito() {
  if (Platform.OS === 'web') {
    // Alert di React Native non mostra nulla sul web
    window.alert(MESSAGGIO_SALVATAGGIO);
    tornaAllaHome();
    return;
  }
  Alert.alert(MESSAGGIO_SALVATAGGIO, undefined, [{ text: 'OK', onPress: tornaAllaHome }], {
    cancelable: false,
  });
}

export default function FormCreazioneLegaBoundary() {
  const [nomeLega, impostaNomeLega] = useState('');
  const [erroreNome, impostaErroreNome] = useState<string>();
  const [altroErrore, impostaAltroErrore] = useState<string>();
  const [regolamento, impostaRegolamento] = useState(REGOLAMENTO_PREDEFINITO);
  const [erroriRegolamento, impostaErroriRegolamento] = useState<ErroriRegolamento>({});
  const [gironeId, impostaGironeId] = useState<number>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  async function salva() {
    if (invioInCorso.current) return;

    Keyboard.dismiss();
    impostaErroreNome(undefined);
    impostaAltroErrore(undefined);
    impostaErroriRegolamento({});

    const validazione = validaNomeLega(nomeLega);
    if (!validazione.ok) {
      impostaErroreNome(validazione.errore);
      return;
    }

    invioInCorso.current = true;
    impostaInvio(true);
    try {
      const esito = await CreazioneLegaControl.creaLega(validazione.nome, gironeId, regolamento);

      if (esito.ok) {
        apriLega(esito.id);
        return;
      }
      if (esito.generale) {
        segnalaSalvataggioNonRiuscito();
        return;
      }
      impostaErroreNome(esito.nome);
      impostaAltroErrore(esito.girone);
      impostaErroriRegolamento({
        bonusGol: esito.bonusGol,
        malusAmmonizione: esito.malusAmmonizione,
        bonusPronosticoEsatto: esito.bonusPronosticoEsatto,
      });
    } catch {
      segnalaSalvataggioNonRiuscito();
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <Schermata
      titolo="Crea nuova lega"
      onIndietro={() => (router.canGoBack() ? router.back() : tornaAllaHome())}
      piede={<PulsantePrincipale etichetta="Salva" caricamento={invio} onPress={salva} />}>
      <CampoTesto
        etichetta="Nome della lega"
        testID="nomeLega"
        errore={erroreNome}
        value={nomeLega}
        onChangeText={(testo) => {
          impostaNomeLega(testo);
          impostaErroreNome(undefined);
        }}
        onSubmitEditing={salva}
        editable={!invio}
        returnKeyType="done"
      />

      <SezioneRegolamento
        regolamento={regolamento}
        errori={erroriRegolamento}
        disabilitato={invio}
        onCambia={(nuovo) => {
          impostaRegolamento(nuovo);
          impostaErroriRegolamento({});
        }}
      />

      <SelettoreGirone
        gironeId={gironeId}
        errore={altroErrore}
        disabilitato={invio}
        onSeleziona={(id) => {
          impostaGironeId(id);
          impostaAltroErrore(undefined);
        }}
      />

      <RiquadroInfo>
        Creando la lega ne diventerai il Presidente di Lega e potrai invitare altri utenti.
      </RiquadroInfo>
    </Schermata>
  );
}
