// Barra di accesso rapido dei mockup: Home, Leghe, Schede, Classifica, Profilo.
// La voce attiva si ricava dall'indirizzo, quindi resta evidenziata anche nelle
// pagine di una lega (la pagina della lega è sotto "Leghe").
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icona, type NomeIcona } from '@/components/ui';
import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Voce = { nome: string; icona: NomeIcona; href: Href; attiva: (percorso: string) => boolean };

const VOCI: Voce[] = [
  { nome: 'Home', icona: 'home', href: '/', attiva: (p) => p === '/' },
  {
    nome: 'Leghe',
    icona: 'leghe',
    href: '/leghe',
    attiva: (p) => p === '/leghe' || /^\/lega\/[^/]+$/.test(p),
  },
  {
    nome: 'Schede',
    icona: 'schede',
    href: '/schede',
    attiva: (p) => p === '/schede' || /^\/lega\/[^/]+\/schede$/.test(p),
  },
  {
    nome: 'Classifica',
    icona: 'classifica',
    href: '/classifica',
    attiva: (p) => p === '/classifica' || /^\/lega\/[^/]+\/classifica$/.test(p),
  },
  { nome: 'Profilo', icona: 'profilo', href: '/profilo', attiva: (p) => p === '/profilo' },
];

export default function BarraAccessoRapido() {
  const tema = useTheme();
  const percorso = usePathname();

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[stili.barra, { backgroundColor: tema.superficie, borderTopColor: tema.bordo }]}>
      <View accessibilityRole="tablist" style={stili.voci}>
        {VOCI.map((voce) => {
          const attiva = voce.attiva(percorso);
          const colore = attiva ? tema.link : tema.testoDebole;

          return (
            <Pressable
              key={voce.nome}
              accessibilityRole="tab"
              accessibilityLabel={voce.nome}
              accessibilityState={{ selected: attiva }}
              onPress={() => router.navigate(voce.href)}
              style={stili.voce}>
              <View style={[stili.icona, attiva && { backgroundColor: tema.primarioChiaro }]}>
                <Icona nome={voce.icona} colore={colore} dimensione={22} />
              </View>
              <Text style={[stili.etichetta, { color: colore }, attiva && stili.attiva]}>{voce.nome}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  barra: { borderTopWidth: 1 },
  voci: { flexDirection: 'row', paddingTop: 8, paddingBottom: 4 },
  voce: { flex: 1, minHeight: 56, alignItems: 'center', gap: 2 },
  icona: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.pillola,
  },
  etichetta: { ...Tipografia.pillola, fontWeight: '500' },
  attiva: { fontWeight: '700' },
});
