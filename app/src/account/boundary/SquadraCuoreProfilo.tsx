// Scheda "Squadra del cuore" del Profilo (mockup FD-MU-4, UC-FD-04 flusso 1.b,
// card US_FD_13): la squadra salvata e il collegamento "Modifica" alla scelta.
import { Link, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { siglaSquadra } from '@/account/boundary/SceltaSquadraBoundary';
import { GestioneSquadraControl, type Squadra } from '@/account/control/GestioneSquadraControl';
import { Avatar, MessaggioErrore, Scheda } from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const sceltaSquadra = '/squadra-cuore';

export default function SquadraCuoreProfilo() {
  const tema = useTheme();
  const [squadra, impostaSquadra] = useState<Squadra>();
  const [errore, impostaErrore] = useState<string>();

  // si ricarica al ritorno dalla scelta, per mostrare la squadra appena salvata (1.b4)
  useFocusEffect(
    useCallback(() => {
      let attivo = true;
      void GestioneSquadraControl.caricaSquadraCuore().then((esito) => {
        if (!attivo) return;
        if (esito.ok) {
          impostaSquadra(esito.squadra);
          impostaErrore(undefined);
        } else {
          impostaErrore(esito.errore);
        }
      });
      return () => {
        attivo = false;
      };
    }, []),
  );

  return (
    <Scheda>
      <View style={stili.riga}>
        {squadra && <Avatar testo={siglaSquadra(squadra.nome)} tono="blu" />}
        <View style={stili.testi}>
          <Text style={[stili.titolo, { color: tema.testoForte }]}>Squadra del cuore</Text>
          {squadra && <Text style={[stili.nome, { color: tema.testoDebole }]}>{squadra.nome}</Text>}
        </View>
        <Link href={`${sceltaSquadra}?origine=profilo` as Href} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="Modifica squadra del cuore" hitSlop={8}>
            <Text style={[stili.modifica, { color: tema.link }]}>Modifica</Text>
          </Pressable>
        </Link>
      </View>
      {errore && (
        <View style={stili.errore}>
          <MessaggioErrore testo={errore} />
        </View>
      )}
    </Scheda>
  );
}

const stili = StyleSheet.create({
  riga: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  testi: { flex: 1, gap: 2 },
  titolo: Tipografia.corpoForte,
  nome: { fontSize: 13 },
  modifica: { ...Tipografia.piccoloForte, textDecorationLine: 'underline' },
  errore: { paddingHorizontal: 16, paddingBottom: 12 },
});
