// Pagina della lega (FD-MU-8): Schede e Classifica per tutti; per il Presidente
// anche il riquadro "Gestione lega".
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icona, PulsanteSecondario, Scheda, Tessera } from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { PartecipantiLegaBoundary } from '@/leghe/boundary/PartecipantiLegaBoundary';

export default function PaginaLegaBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();
  const tema = useTheme();

  return (
    <LegheBoundary titolo="Lega" idLega={idLega} onIndietro={() => router.navigate('/leghe')}>
      {([lega]) => lega ? (
        <>
          <ThemedText type="subtitle">{lega.nome}</ThemedText>
          <View style={stili.riga}>
            <View style={stili.meta}>
              <PulsanteSecondario
                etichetta="Schede"
                tono="blu"
                icona="schede"
                href={{ pathname: '/lega/[idLega]/schede', params: { idLega: lega.id } }}
              />
            </View>
            <View style={stili.meta}>
              <PulsanteSecondario
                etichetta="Classifica"
                tono="blu"
                icona="classifica"
                href={{ pathname: '/lega/[idLega]/classifica', params: { idLega: lega.id } }}
              />
            </View>
          </View>
          {lega.presidente && (
            <Scheda tono="accento" style={stili.gestione}>
              <View style={stili.titoloGestione}>
                <Icona nome="lucchetto" colore={tema.accentoTesto} dimensione={16} />
                <Text accessibilityRole="header" style={[stili.testoGestione, { color: tema.accentoTesto }]}>
                  Gestione lega · solo Presidente
                </Text>
              </View>
              <View style={stili.riga}>
                <Tessera
                  icona="posta"
                  tono="arancione"
                  titolo="Invita utenti"
                  descrizione="Invito via email"
                  href={{ pathname: '/lega/[idLega]/invita', params: { idLega: lega.id } }}
                />
                <Tessera
                  icona="persone"
                  tono="arancione"
                  titolo="Partecipanti"
                  descrizione="Accetta o rimuovi"
                  href={{ pathname: '/lega/[idLega]/partecipanti', params: { idLega: lega.id } }}
                />
              </View>
              <View style={stili.riga}>
                <Tessera
                  icona="calendario"
                  tono="arancione"
                  titolo="Partite di giornata"
                  descrizione="Genera le schede"
                  href={{ pathname: '/lega/[idLega]/partite-giornata', params: { idLega: lega.id } }}
                />
                <Tessera
                  icona="calcolatrice"
                  tono="arancione"
                  titolo="Calcolo giornata"
                  descrizione="Calcola e pubblica"
                  href={{ pathname: '/lega/[idLega]/calcolo-giornata', params: { idLega: lega.id } }}
                />
              </View>
            </Scheda>
          )}
          <PartecipantiLegaBoundary idLega={lega.id} />
        </>
      ) : (
        <ThemedText>Lega non disponibile.</ThemedText>
      )}
    </LegheBoundary>
  );
}

const stili = StyleSheet.create({
  riga: { flexDirection: 'row', gap: 12 },
  meta: { flex: 1 },
  gestione: { gap: 12, padding: 14 },
  titoloGestione: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testoGestione: Tipografia.corpoForte,
});
