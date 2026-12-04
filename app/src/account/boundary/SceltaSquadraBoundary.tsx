// SceltaSquadraBoundary (RAD): scelta o modifica della squadra del cuore, UC-FD-04, mockup FD-MU-3.
// Si apre con ?origine=registrazione (passo 2 della registrazione) o ?origine=profilo (flusso 1.b).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  caricaSquadre,
  MSG_ERRORE_CARICAMENTO,
  salva,
  type Squadra,
} from '@/account/api/accountApi';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

const colori = Colors.light;

type Stato = 'caricamento' | 'errore' | 'dati';

/** Iniziali per l'avatar della riga (massimo due lettere). */
function iniziali(nome: string): string {
  const parole = nome.trim().split(/\s+/);
  const lettere = parole.length > 1 ? parole[0][0] + parole[1][0] : nome.slice(0, 2);
  return lettere.toUpperCase();
}

export default function SceltaSquadraBoundary() {
  const { origine } = useLocalSearchParams<{ origine?: string }>();
  const daProfilo = origine === 'profilo';

  const [stato, setStato] = useState<Stato>('caricamento');
  const [squadre, setSquadre] = useState<Squadra[]>([]);
  const [idSquadraCuore, setIdSquadraCuore] = useState<number | null>(null); // squadra salvata
  const [squadraCuore, setSquadraCuore] = useState<number | null>(null); // squadra selezionata
  const [errore, setErrore] = useState<string | null>(null);
  const [salvataggio, setSalvataggio] = useState(false);

  const [tentativo, setTentativo] = useState(0); // "Riprova" lo incrementa e rilancia il caricamento

  // Lo stato si aggiorna solo quando arriva la risposta; se la schermata si chiude prima, la si ignora.
  useEffect(() => {
    let attiva = true;
    caricaSquadre()
      .then((dati) => {
        if (!attiva) return;
        setSquadre(dati.squadre);
        setIdSquadraCuore(dati.idSquadraCuore);
        setSquadraCuore(dati.idSquadraCuore); // 1.b2: la squadra attuale parte già selezionata
        setStato('dati');
      })
      .catch(() => {
        if (attiva) setStato('errore');
      });
    return () => {
      attiva = false;
    };
  }, [tentativo]);

  const riprova = () => {
    setStato('caricamento');
    setTentativo((n) => n + 1);
  };

  // Un secondo tocco sulla squadra selezionata la deseleziona (serve a TC_1.5_1: nessuna selezione).
  const selezionaSquadra = (id: number) => {
    setErrore(null);
    setSquadraCuore((attuale) => (attuale === id ? null : id));
  };

  const tornaIndietro = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onSalva = async () => {
    setSalvataggio(true);
    setErrore(null);
    const esito = await salva(squadraCuore);
    setSalvataggio(false);
    if (!esito.ok) {
      setErrore(esito.errore); // 4.a1 o 5.a1: la squadra precedente resta salvata
      return;
    }
    if (daProfilo) tornaIndietro(); // dal Profilo si torna al Profilo
    else router.replace('/'); // dalla registrazione si prosegue verso la Home
  };

  const squadraSalvata = squadre.find((squadra) => squadra.id === idSquadraCuore);

  return (
    <SafeAreaView style={styles.schermata}>
      <View style={styles.colonna}>
        <View style={styles.intestazione}>
          <Pressable
            onPress={tornaIndietro}
            accessibilityRole="button"
            accessibilityLabel="Indietro"
            hitSlop={8}
            style={styles.indietro}>
            <Text style={styles.indietroTesto}>‹</Text>
          </Pressable>
          <View style={styles.titoli}>
            <Text style={styles.titolo} accessibilityRole="header">
              Squadra del cuore
            </Text>
            {!daProfilo && (
              <Text style={styles.sottotitolo}>Passo 2 di 2: scegli la squadra da seguire</Text>
            )}
          </View>
        </View>

        {stato === 'caricamento' && (
          <View style={styles.centro}>
            <ActivityIndicator accessibilityLabel="Caricamento delle squadre" />
          </View>
        )}

        {stato === 'errore' && (
          <View style={styles.centro}>
            <Text style={styles.errore} testID="squadra-cuore-errore">
              {MSG_ERRORE_CARICAMENTO}
            </Text>
            <Pressable
              onPress={riprova}
              accessibilityRole="button"
              accessibilityLabel="Riprova"
              style={styles.pulsanteSecondario}>
              <Text style={styles.pulsanteSecondarioTesto}>Riprova</Text>
            </Pressable>
          </View>
        )}

        {stato === 'dati' && (
          <>
            <FlatList
              testID="squadra-cuore-elenco"
              data={squadre}
              keyExtractor={(squadra) => String(squadra.id)}
              contentContainerStyle={styles.elenco}
              ListHeaderComponent={
                <View style={styles.testata}>
                  <Text style={styles.info}>
                    Scegliendo la squadra del cuore avrai il calendario delle sue partite in casa, per
                    andarla a vedere allo stadio.
                  </Text>
                  {daProfilo && squadraSalvata && (
                    // 1.b2: si mostra l'attuale squadra salvata sopra l'elenco
                    <View style={styles.attuale}>
                      <Text style={styles.etichetta}>Squadra salvata</Text>
                      <Text style={styles.attualeNome}>{squadraSalvata.nome}</Text>
                    </View>
                  )}
                  <Text style={styles.etichetta}>SQUADRE DI SERIE D</Text>
                </View>
              }
              renderItem={({ item, index }) => {
                const selezionata = item.id === squadraCuore;
                return (
                  <Pressable
                    testID={`squadra-cuore-squadra-${item.id}`}
                    onPress={() => selezionaSquadra(item.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selezionata }}
                    accessibilityLabel={item.nome}
                    style={[
                      styles.riga,
                      index === 0 && styles.rigaPrima,
                      index === squadre.length - 1 && styles.rigaUltima,
                      selezionata && styles.rigaSelezionata,
                    ]}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarTesto}>{iniziali(item.nome)}</Text>
                    </View>
                    <View style={styles.rigaTesti}>
                      <Text style={styles.rigaNome}>{item.nome}</Text>
                      <Text style={styles.rigaCitta}>{item.citta}</Text>
                    </View>
                    <Text style={styles.spunta}>{selezionata ? '✓' : ''}</Text>
                  </Pressable>
                );
              }}
            />

            <View style={styles.piede}>
              {errore && (
                <Text style={styles.errore} testID="squadra-cuore-errore" accessibilityLiveRegion="polite">
                  {errore}
                </Text>
              )}
              <Pressable
                testID="squadra-cuore-salva"
                onPress={onSalva}
                disabled={salvataggio}
                accessibilityRole="button"
                accessibilityLabel="Salva"
                accessibilityState={{ disabled: salvataggio, busy: salvataggio }}
                style={({ pressed }) => [styles.pulsante, pressed && styles.premuto]}>
                {salvataggio ? (
                  <ActivityIndicator color={colori.background} />
                ) : (
                  <Text style={styles.pulsanteTesto}>Salva</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  schermata: {
    flex: 1,
    backgroundColor: colori.background,
  },
  colonna: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  intestazione: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  indietro: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.two,
    backgroundColor: colori.backgroundElement,
  },
  indietroTesto: {
    fontSize: 24,
    color: colori.text,
  },
  titoli: {
    flex: 1,
    gap: Spacing.half,
  },
  titolo: {
    fontSize: 22,
    fontWeight: '800',
    color: colori.text,
  },
  sottotitolo: {
    fontSize: 13,
    color: colori.textSecondary,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  elenco: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  testata: {
    gap: Spacing.three,
    paddingBottom: Spacing.two,
  },
  info: {
    fontSize: 14,
    color: colori.text,
    backgroundColor: colori.backgroundElement,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  attuale: {
    gap: Spacing.one,
  },
  attualeNome: {
    fontSize: 16,
    fontWeight: '700',
    color: colori.text,
  },
  etichetta: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colori.textSecondary,
  },
  riga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 60,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderColor: colori.backgroundSelected,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  rigaPrima: {
    borderTopWidth: 1,
    borderTopLeftRadius: Spacing.three,
    borderTopRightRadius: Spacing.three,
  },
  rigaUltima: {
    borderBottomLeftRadius: Spacing.three,
    borderBottomRightRadius: Spacing.three,
  },
  rigaSelezionata: {
    backgroundColor: colori.backgroundSelected,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colori.backgroundElement,
  },
  avatarTesto: {
    fontSize: 13,
    fontWeight: '700',
    color: colori.text,
  },
  rigaTesti: {
    flex: 1,
  },
  rigaNome: {
    fontSize: 16,
    fontWeight: '600',
    color: colori.text,
  },
  rigaCitta: {
    fontSize: 13,
    color: colori.textSecondary,
  },
  spunta: {
    width: 24,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    color: colori.text,
  },
  piede: {
    gap: Spacing.two,
    padding: Spacing.three,
  },
  errore: {
    fontSize: 14,
    // TODO: sostituire con un futuro colore di errore definito in constants/theme.ts
    color: '#B3261E',
  },
  pulsante: {
    height: 52,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colori.text,
  },
  premuto: {
    opacity: 0.85,
  },
  pulsanteTesto: {
    fontSize: 16,
    fontWeight: '700',
    color: colori.background,
  },
  pulsanteSecondario: {
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: colori.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulsanteSecondarioTesto: {
    fontSize: 16,
    fontWeight: '700',
    color: colori.text,
  },
});
