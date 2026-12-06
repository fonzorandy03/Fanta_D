// Elenco delle leghe dell'utente (Home e scheda "Leghe"): una riga per lega con
// l'avatar, il nome e il ruolo, e il pulsante per crearne una nuova.
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar, Icona, inizialeDi, Pillola, PulsantePrincipale, TitoloSezione } from '@/components/ui';
import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';

export function ListaLeghe({ leghe, titolo }: { leghe: LegaUtente[]; titolo?: string }) {
  const nuova = (
    <PulsantePrincipale tono="accento" compatto etichetta="+ Crea nuova lega" href="/crea-lega" />
  );

  return (
    <>
      {titolo ? <TitoloSezione testo={titolo} destra={nuova} /> : <View style={stili.azione}>{nuova}</View>}
      {leghe.length === 0 ? (
        <ThemedText>Non fai ancora parte di una lega.</ThemedText>
      ) : (
        leghe.map((lega) => <RigaLega key={lega.id} lega={lega} />)
      )}
    </>
  );
}

export type PercorsoLega = '/lega/[idLega]' | '/lega/[idLega]/schede' | '/lega/[idLega]/classifica';

export function RigaLega({ lega, percorso = '/lega/[idLega]' }: { lega: LegaUtente; percorso?: PercorsoLega }) {
  const tema = useTheme();

  return (
    <Link href={{ pathname: percorso, params: { idLega: lega.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([stili.riga, { backgroundColor: tema.superficie, borderColor: tema.bordo }])}>
        <Avatar testo={inizialeDi(lega.nome)} tono="blu" dimensione={44} />
        <View style={stili.testi}>
          <Text numberOfLines={1} style={[stili.nome, { color: tema.testoForte }]}>{lega.nome}</Text>
          <Pillola testo={lega.presidente ? 'Presidente' : 'Fanta-Allenatore'} tono={lega.presidente ? 'arancione' : 'blu'} />
        </View>
        <Icona nome="avanti" colore={tema.testoDebole} dimensione={18} />
      </Pressable>
    </Link>
  );
}

const stili = StyleSheet.create({
  azione: { alignItems: 'flex-end' },
  riga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: Raggi.grande,
  },
  testi: { flex: 1, gap: 6 },
  nome: Tipografia.corpoForte,
});
