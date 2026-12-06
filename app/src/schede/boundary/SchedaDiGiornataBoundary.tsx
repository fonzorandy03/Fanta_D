// Compilazione della scheda partita (UC-FD-02, mockup FD-MU-14).
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icona, Intestazione, Pillola, RiquadroAvviso } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { CompilazioneSchedaControl, type EsitoScheda } from '@/schede/control/CompilazioneSchedaControl';
import type { Rosa, Scheda } from '@/schede/dao/schedaDao';
import { CALCIATORI_DA_SCHIERARE, GOL_MASSIMI, leggiGol, MESSAGGI } from '@/schede/validazione/scheda';

import { RosaSquadra, Stemma } from './componentiScheda';
import { formattaDataOra } from './formattazionePartita';
import SchedaChiusaBoundary from './SchedaChiusaBoundary';
import { stili, stiliSchede } from './schede.stili';

type Errori = { risultato?: string; calciatori?: string; generale?: string };

function schieratiIn(scheda: Scheda): number[] {
  return [...scheda.squadraCasa.calciatori, ...scheda.squadraOspite.calciatori]
    .filter((c) => c.schierato)
    .map((c) => c.id);
}

export default function SchedaDiGiornataBoundary({ idScheda }: { idScheda: string }) {
  const router = useRouter();
  const [esito, impostaEsito] = useState<EsitoScheda>();
  const [golCasa, impostaGolCasa] = useState('');
  const [golOspite, impostaGolOspite] = useState('');
  const [scelti, impostaScelti] = useState<number[]>([]);
  const [errori, impostaErrori] = useState<Errori>({});
  const [salvata, impostaSalvata] = useState(false);
  const [invio, impostaInvio] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const invioInCorso = useRef(false);
  const scorrimento = useRef<ScrollViewInstance>(null);
  const posizioni = useRef({ risultato: 0, calciatori: 0 });

  useEffect(() => {
    let attivo = true;
    void CompilazioneSchedaControl.caricaScheda(idScheda).then((nuovoEsito) => {
      if (!attivo) return;
      if (nuovoEsito.stato === 'aperta') {
        const { scheda } = nuovoEsito;
        impostaGolCasa(scheda.golCasa === null ? '' : String(scheda.golCasa));
        impostaGolOspite(scheda.golOspite === null ? '' : String(scheda.golOspite));
        impostaScelti(schieratiIn(scheda));
      }
      impostaEsito(nuovoEsito);
    });
    return () => {
      attivo = false;
    };
  }, [idScheda, tentativo]);

  const scheda = esito?.stato === 'aperta' || esito?.stato === 'chiusa' ? esito.scheda : undefined;

  function torna() {
    if (router.canGoBack()) router.back();
    else if (scheda) router.replace({ pathname: '/lega/[idLega]/schede', params: { idLega: scheda.idLega } });
    else router.replace('/');
  }

  function riprova() {
    impostaEsito(undefined);
    impostaTentativo((numero) => numero + 1);
  }

  function cambiaGol(imposta: (testo: string) => void, testo: string) {
    imposta(testo);
    impostaSalvata(false);
    impostaErrori((correnti) => ({ ...correnti, risultato: undefined, generale: undefined }));
  }

  function cambiaCalciatore(idCalciatore: number) {
    impostaSalvata(false);
    impostaErrori((correnti) => ({ ...correnti, calciatori: undefined, generale: undefined }));
    impostaScelti((correnti) =>
      correnti.includes(idCalciatore)
        ? correnti.filter((id) => id !== idCalciatore)
        : [...correnti, idCalciatore],
    );
  }

  async function salva(daSalvare: Scheda) {
    if (invioInCorso.current) return;

    invioInCorso.current = true;
    impostaInvio(true);
    impostaSalvata(false);
    impostaErrori({});
    try {
      const risultato = await CompilazioneSchedaControl.salva(daSalvare, {
        golCasa,
        golOspite,
        calciatori: scelti,
      });

      if (risultato.esito === 'salvata') {
        impostaEsito({ stato: 'aperta', scheda: risultato.scheda });
        impostaSalvata(true);
      } else if (risultato.esito === 'chiusa') {
        impostaEsito({ stato: 'chiusa', scheda: risultato.scheda });
      } else {
        impostaErrori(risultato);
        // porta in vista il primo campo da correggere
        const campo = risultato.risultato ? 'risultato' : risultato.calciatori && 'calciatori';
        if (campo) scorrimento.current?.scrollTo?.({ y: posizioni.current[campo], animated: true });
      }
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  if (esito?.stato === 'chiusa') {
    return <SchedaChiusaBoundary scheda={esito.scheda} onTorna={torna} />;
  }

  return (
    <SafeAreaView style={stili.schermata} edges={['top', 'left', 'right', 'bottom']}>
      <Intestazione
        titolo={
          scheda ? `${scheda.squadraCasa.nome} – ${scheda.squadraOspite.nome}` : 'Scheda partita'
        }
        sottotitolo={
          scheda &&
          `${formattaDataOra(scheda.dataOra)} · la scheda si chiude ${formattaDataOra(scheda.inizioGiornata)}, all’inizio della giornata`
        }
        onIndietro={torna}
      />

      {!esito && (
        <ActivityIndicator accessibilityLabel="Caricamento della scheda" style={stili.attesa} />
      )}

      {(esito?.stato === 'vietata' || esito?.stato === 'non_disponibile') && (
        <View style={stili.contenuto}>
          <Text accessibilityRole="alert" style={stili.testo}>{esito.messaggio}</Text>
          {esito.stato === 'non_disponibile' && (
            <Pressable accessibilityRole="button" onPress={riprova} style={stili.pulsante}>
              <Text style={stili.testoPulsante}>Riprova</Text>
            </Pressable>
          )}
        </View>
      )}

      {esito?.stato === 'aperta' && (
        <KeyboardAvoidingView behavior="padding" style={stili.schermata}>
          <ScrollView
            ref={scorrimento}
            style={stili.schermata}
            contentContainerStyle={stili.contenuto}
            keyboardShouldPersistTaps="handled">
            <View
              style={stiliSchede.scheda}
              onLayout={(e) => (posizioni.current.risultato = e.nativeEvent.layout.y)}>
              <Text style={stili.sezione}>RISULTATO ESATTO</Text>
              <View style={stiliSchede.risultato}>
                <CampoGol
                  squadra={esito.scheda.squadraCasa}
                  valore={golCasa}
                  errato={!!errori.risultato && leggiGol(golCasa) === undefined}
                  bloccato={invio}
                  onCambia={(testo) => cambiaGol(impostaGolCasa, testo)}
                />
                <Text style={stiliSchede.trattino}>–</Text>
                <CampoGol
                  ospite
                  squadra={esito.scheda.squadraOspite}
                  valore={golOspite}
                  errato={!!errori.risultato && leggiGol(golOspite) === undefined}
                  bloccato={invio}
                  onCambia={(testo) => cambiaGol(impostaGolOspite, testo)}
                />
              </View>
              {errori.risultato && <Errore testo={errori.risultato} />}
            </View>

            <View
              style={{ gap: 12 }}
              onLayout={(e) => (posizioni.current.calciatori = e.nativeEvent.layout.y)}>
              <View style={stili.rigaSezione}>
                <Text style={stili.sezione}>CALCIATORI SCHIERATI</Text>
                <View accessibilityLiveRegion="polite">
                  <Pillola
                    testo={`${scelti.length}/${CALCIATORI_DA_SCHIERARE}`}
                    tono={scelti.length === CALCIATORI_DA_SCHIERARE ? 'blu' : 'arancione'}
                  />
                </View>
              </View>
              <View style={stiliSchede.conteggi}>
                {[esito.scheda.squadraCasa, esito.scheda.squadraOspite].map((rosa) => (
                  <Conteggio key={rosa.id} rosa={rosa} scelti={scelti} />
                ))}
              </View>
              <Text style={stiliSchede.indicazione}>
                Schiera 5 calciatori in totale, con almeno 1 calciatore per ciascuna squadra.
              </Text>
              {errori.calciatori && <Errore testo={errori.calciatori} />}
            </View>

            {[esito.scheda.squadraCasa, esito.scheda.squadraOspite].map((rosa) => (
              <RosaSquadra
                key={rosa.id}
                rosa={rosa}
                scelti={scelti}
                bonusGol={esito.scheda.bonusGol}
                onCambia={cambiaCalciatore}
              />
            ))}
          </ScrollView>

          <View style={stili.piede}>
            {errori.generale && (
              <Text accessibilityRole="alert" style={stili.errore}>{errori.generale}</Text>
            )}
            {salvata && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={stili.conferma}>
                {MESSAGGI.salvataggioRiuscito}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Salva"
              aria-busy={invio}
              aria-disabled={invio}
              disabled={invio}
              onPress={() => salva(esito.scheda)}
              style={({ pressed }) => [stili.pulsante, pressed && stili.pulsantePremuto]}>
              {invio ? (
                <ActivityIndicator color={stili.testoPulsante.color} />
              ) : (
                <Text style={stili.testoPulsante}>Salva</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function Errore({ testo }: { testo: string }) {
  return <RiquadroAvviso tono="errore" testo={testo} />;
}

type PropCampo = {
  squadra: Rosa;
  valore: string;
  ospite?: boolean;
  errato: boolean;
  bloccato: boolean;
  onCambia: (testo: string) => void;
};

function CampoGol({ squadra, valore, ospite, errato, bloccato, onCambia }: PropCampo) {
  // da vuoto, "−" parte da 0 e "+" da 1
  const sposta = (passo: number) => {
    const nuovo = (leggiGol(valore) ?? 0) + passo;
    onCambia(String(Math.min(GOL_MASSIMI, Math.max(0, nuovo))));
  };

  return (
    <View style={stiliSchede.squadra}>
      <Stemma nome={squadra.nome} ospite={ospite} />
      <Text style={stiliSchede.nomeSquadra}>{squadra.nome}</Text>
      <View style={stiliSchede.contaGol}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Togli un gol ${squadra.nome}`}
          disabled={bloccato}
          onPress={() => sposta(-1)}
          style={stiliSchede.passo}>
          <Text style={stiliSchede.segno}>−</Text>
        </Pressable>
        <TextInput
          accessibilityLabel={`Gol ${squadra.nome}`}
          value={valore}
          onChangeText={onCambia}
          editable={!bloccato}
          keyboardType="number-pad"
          maxLength={3}
          style={[stiliSchede.gol, errato && stiliSchede.golErrato]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Aggiungi un gol ${squadra.nome}`}
          disabled={bloccato}
          onPress={() => sposta(1)}
          style={stiliSchede.passo}>
          <Text style={stiliSchede.segno}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Conteggio({ rosa, scelti }: { rosa: Rosa; scelti: number[] }) {
  const numero = rosa.calciatori.filter((c) => scelti.includes(c.id)).length;
  const manca = numero === 0 && scelti.length > 0;
  const colore = manca ? Colors.light.danger : Colors.light.link;

  return (
    <View style={[stiliSchede.conteggio, manca ? stiliSchede.conteggioMancante : stiliSchede.conteggioOk]}>
      <Icona nome={manca ? 'avviso' : 'spunta'} colore={colore} dimensione={18} />
      <Text
        style={[
          stiliSchede.testoConteggio,
          manca ? stiliSchede.testoConteggioMancante : stiliSchede.testoConteggioOk,
        ]}>
        {rosa.nome}: {numero} (min. 1)
      </Text>
    </View>
  );
}
