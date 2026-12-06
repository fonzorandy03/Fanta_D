import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';

import { MessaggioErrore, PulsanteSecondario, RiquadroInfo, Scheda, Schermata } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { GestioneNotificheControl } from '@/notifiche/control/GestioneNotificheControl';
import type { Notifica } from '@/notifiche/dao/notificaDao';

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

export default function NotificaBoundary({ onIndietro }: { onIndietro: () => void }) {
  const tema = useTheme();
  const [notifiche, impostaNotifiche] = useState<Notifica[]>();
  const [pagina, impostaPagina] = useState(0);
  const [altre, impostaAltre] = useState(false);
  const [erroreElenco, impostaErroreElenco] = useState<string>();
  const [erroreLettura, impostaErroreLettura] = useState<string>();
  const [tentativo, impostaTentativo] = useState(0);
  const [invio, impostaInvio] = useState<string>();
  const letturaInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void GestioneNotificheControl.elencoNotifiche(pagina).then((esito) => {
      if (!attivo) return;
      if (!esito.ok) {
        impostaErroreElenco(esito.errore);
        return;
      }
      impostaNotifiche((precedenti) => {
        if (pagina === 0 || !precedenti) return esito.dati.notifiche;
        const idPresenti = new Set(precedenti.map((notifica) => notifica.id));
        return [...precedenti, ...esito.dati.notifiche.filter((notifica) => !idPresenti.has(notifica.id))];
      });
      impostaAltre(esito.dati.altre);
    });
    return () => { attivo = false; };
  }, [pagina, tentativo]);

  async function apri(notifica: Notifica) {
    if (notifica.letta || letturaInCorso.current) return;
    letturaInCorso.current = true;
    impostaInvio(notifica.id);
    impostaErroreLettura(undefined);
    try {
      const esito = await GestioneNotificheControl.segnaComeLetta(notifica.id);
      if (esito.ok) {
        impostaNotifiche((correnti) => correnti?.map((riga) => riga.id === notifica.id ? { ...riga, letta: true } : riga));
      } else {
        impostaErroreLettura(esito.errore);
      }
    } finally {
      letturaInCorso.current = false;
      impostaInvio(undefined);
    }
  }

  return (
    <Schermata titolo="Notifiche" onIndietro={onIndietro}>
      {!notifiche && !erroreElenco && <ActivityIndicator accessibilityLabel="Caricamento notifiche" />}
      {notifiche?.length === 0 && <RiquadroInfo>Nessuna notifica.</RiquadroInfo>}
      {notifiche?.map((notifica) => (
        <Scheda key={notifica.id} tono={notifica.letta ? 'normale' : 'selezionata'}>
          <Pressable
            accessibilityRole={notifica.letta ? undefined : 'button'}
            accessibilityLabel={notifica.letta ? undefined : `Segna come letta: ${notifica.messaggio}`}
            accessibilityState={notifica.letta ? undefined : { busy: invio === notifica.id, disabled: !!invio }}
            disabled={notifica.letta || !!invio}
            onPress={() => void apri(notifica)}
            style={stili.riga}>
            <View style={stili.intestazione}>
              {!notifica.letta && <View testID={`notifica-non-letta-${notifica.id}`} style={[stili.pallino, { backgroundColor: tema.accento }]} />}
              <Text style={{ color: tema.testoDebole }}>{formatoData.format(new Date(notifica.dataInvio))}</Text>
            </View>
            <Text style={{ color: tema.testoForte }}>{notifica.messaggio}</Text>
          </Pressable>
        </Scheda>
      ))}
      {erroreLettura && <MessaggioErrore testo={erroreLettura} />}
      {erroreElenco && <MessaggioErrore testo={erroreElenco} />}
      {(altre || erroreElenco) && (
        <PulsanteSecondario etichetta={erroreElenco ? 'Riprova' : 'Carica altre'} tono="blu" onPress={() => {
          if (erroreElenco) {
            impostaErroreElenco(undefined);
            impostaTentativo((valore) => valore + 1);
          } else {
            impostaAltre(false);
            impostaPagina((valore) => valore + 1);
          }
        }} />
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  riga: { gap: 8, padding: 16 },
  intestazione: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pallino: { width: 8, height: 8, borderRadius: 4 },
});
