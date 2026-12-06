import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  CampoTesto,
  EtichettaSezione,
  inizialeDi,
  MessaggioErrore,
  Pillola,
  PulsantePrincipale,
  PulsanteSecondario,
  RiquadroInfo,
  Schermata,
  type TonoPillola,
} from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import type { InvitoInviato } from '@/leghe/dao/invitoDao';

const etichette: Record<string, string> = {
  inviato: 'Inviato',
  in_attesa_approvazione: 'In attesa di approvazione',
  accettato: 'Accettato',
  rifiutato: 'Rifiutato',
  scaduto: 'Scaduto',
  annullato: 'Annullato',
};

const toni: Record<string, TonoPillola> = {
  inviato: 'arancione',
  in_attesa_approvazione: 'arancione',
  accettato: 'blu',
  rifiutato: 'rosso',
  scaduto: 'grigio',
  annullato: 'grigio',
};

export default function FormInvitoBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();
  return <FormInvito key={idLega} idLega={idLega} />;
}

function FormInvito({ idLega }: { idLega: string }) {
  const tema = useTheme();
  const invioInCorso = useRef(false);
  const [email, impostaEmail] = useState('');
  const [inviti, impostaInviti] = useState<InvitoInviato[]>();
  const [caricamento, impostaCaricamento] = useState(true);
  const [invio, impostaInvio] = useState(false);
  const [erroreElenco, impostaErroreElenco] = useState<string>();
  const [messaggio, impostaMessaggio] = useState<{ testo: string; errore: boolean }>();
  const [tentativo, impostaTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;
    void GestioneInvitoControl.elencoInviti(idLega).then((esito) => {
      if (!attivo) return;
      if (esito.ok) {
        impostaInviti(esito.dati);
        impostaErroreElenco(undefined);
      } else {
        impostaInviti(undefined);
        impostaErroreElenco(esito.errore);
      }
      impostaCaricamento(false);
    });
    return () => { attivo = false; };
  }, [idLega, tentativo]);

  function ricarica() {
    impostaCaricamento(true);
    impostaErroreElenco(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  async function invia() {
    if (invioInCorso.current || caricamento || !inviti) return;
    invioInCorso.current = true;
    impostaInvio(true);
    impostaMessaggio(undefined);
    try {
      const esito = await GestioneInvitoControl.inviaInvito(idLega, email);
      if (esito.ok) {
        impostaEmail('');
        impostaMessaggio({ testo: 'Invito inviato', errore: false });
        ricarica();
      } else {
        impostaMessaggio({ testo: esito.errore, errore: true });
      }
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  return (
    <Schermata
      titolo="Invita utenti"
      onIndietro={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      {inviti && (
        <>
          <CampoTesto
            etichetta="Email del destinatario"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            editable={!invio}
            keyboardType="email-address"
            errore={messaggio?.errore ? messaggio.testo : undefined}
            onChangeText={impostaEmail}
            onSubmitEditing={invia}
            value={email}
          />
          <PulsantePrincipale
            etichetta={invio ? 'Invio in corso…' : 'Invia invito'}
            icona="posta"
            disabilitato={invio || caricamento}
            onPress={invia}
          />
        </>
      )}
      {messaggio && !messaggio.errore && (
        <View accessibilityLiveRegion="polite">
          <RiquadroInfo>{messaggio.testo}</RiquadroInfo>
        </View>
      )}
      <EtichettaSezione testo="Inviti inviati" />
      {caricamento && <Text accessibilityLiveRegion="polite" style={{ color: tema.testoDebole }}>Caricamento…</Text>}
      {erroreElenco && (
        <>
          <MessaggioErrore testo={erroreElenco} />
          <PulsanteSecondario etichetta="Riprova" tono="blu" onPress={ricarica} />
        </>
      )}
      {!caricamento && inviti?.length === 0 && (
        <Text style={{ color: tema.testoDebole }}>Nessun invito inviato.</Text>
      )}
      {inviti && inviti.length > 0 && (
        <View style={[stili.elenco, { backgroundColor: tema.superficie, borderColor: tema.bordo }]}>
          {inviti.map((invito, indice) => (
            <View
              key={invito.id}
              style={[stili.riga, indice > 0 && { borderTopWidth: 1, borderTopColor: tema.bordo }]}>
              <Avatar testo={inizialeDi(invito.email)} />
              <Text numberOfLines={1} style={[stili.email, { color: tema.testoForte }]}>{invito.email}</Text>
              <Pillola testo={etichette[invito.stato] ?? invito.stato} tono={toni[invito.stato] ?? 'grigio'} />
            </View>
          ))}
        </View>
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  elenco: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  email: { flex: 1, ...Tipografia.corpo, fontWeight: '600' },
});
