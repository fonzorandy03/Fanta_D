import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { GestioneSegnalazioniControl, LIMITE_DESCRIZIONE } from '@/admin/control/GestioneSegnalazioniControl';
import { Icona, MessaggioErrore, PulsantePrincipale, Scheda, Schermata } from '@/components/ui';
import { Raggi, Spacing, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function FormSegnalazioneBoundary({ onIndietro }: { onIndietro: () => void }) {
  const tema = useTheme();
  const [descrizione, impostaDescrizione] = useState('');
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const [inviata, impostaInviata] = useState(false);
  const richiesta = useRef(false);
  const lunghezza = Array.from(descrizione.trim()).length;

  async function invia() {
    if (richiesta.current) return;
    richiesta.current = true;
    impostaInvio(true);
    impostaErrore(undefined);
    const esito = await GestioneSegnalazioniControl.inviaSegnalazione(descrizione);
    richiesta.current = false;
    impostaInvio(false);
    if (esito.ok) impostaInviata(true);
    else impostaErrore(esito.errore);
  }

  return (
    <Schermata
      titolo="Segnala un problema"
      sottotitolo="Raccontaci cosa è successo nell’app."
      onIndietro={invio ? undefined : onIndietro}
      piede={inviata
        ? <PulsantePrincipale etichetta="Torna al profilo" onPress={onIndietro} />
        : <PulsantePrincipale etichetta={invio ? 'Invio in corso…' : 'Invia segnalazione'}
            disabilitato={invio} onPress={() => void invia()} />}
    >
      {inviata ? (
        <Scheda style={stili.scheda}>
          <View style={[stili.icona, { backgroundColor: tema.successoChiaro }]}>
            <Icona nome="spunta" colore={tema.successo} dimensione={24} />
          </View>
          <Text accessibilityRole="header" style={[Tipografia.corpoForte, { color: tema.testoForte }]}>
            Segnalazione inviata.
          </Text>
        </Scheda>
      ) : (
        <Scheda style={stili.scheda}>
          <Text style={[Tipografia.corpoForte, { color: tema.testoForte }]}>Descrizione</Text>
          <TextInput
            accessibilityLabel="Descrizione"
            accessibilityHint="Massimo 300 caratteri"
            editable={!invio}
            multiline
            onChangeText={(testo) => {
              impostaDescrizione(testo);
              impostaErrore(undefined);
            }}
            placeholder="Indica dove si è verificato il problema e cosa stavi facendo."
            placeholderTextColor={tema.testoDebole}
            textAlignVertical="top"
            value={descrizione}
            style={[stili.descrizione, { color: tema.testoForte, backgroundColor: tema.sfondo,
              borderColor: errore || lunghezza > LIMITE_DESCRIZIONE ? tema.danger : tema.bordo }]}
          />
          <Text accessibilityLabel={lunghezza + ' caratteri su ' + LIMITE_DESCRIZIONE}
            style={[Tipografia.piccolo, stili.contatore, {
              color: lunghezza > LIMITE_DESCRIZIONE ? tema.danger : tema.testoDebole,
            }]}>
            {lunghezza}/{LIMITE_DESCRIZIONE}
          </Text>
          {errore && <MessaggioErrore testo={errore} />}
        </Scheda>
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  scheda: { padding: Spacing.four, gap: Spacing.three },
  descrizione: { ...Tipografia.corpo, minHeight: 150, borderWidth: 1, borderRadius: Raggi.medio, padding: Spacing.three },
  contatore: { textAlign: 'right' },
  icona: { alignSelf: 'flex-start', padding: Spacing.two, borderRadius: Raggi.pillola },
});
