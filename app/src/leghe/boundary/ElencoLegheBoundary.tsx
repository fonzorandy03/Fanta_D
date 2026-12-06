import { Link } from 'expo-router';
import { View } from 'react-native';

import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ThemedText } from '@/components/themed-text';

export default function ElencoLegheBoundary() {
  return (
    <LegheBoundary titolo="Le mie leghe">
      {(leghe) => <>
      <Link href="/crea-lega">
        <ThemedText type="link">+ Crea nuova lega</ThemedText>
      </Link>
      {leghe.length === 0 ? (
        <ThemedText>Non fai ancora parte di una lega.</ThemedText>
      ) : (
        leghe.map((lega) => (
          <View key={lega.id}>
            <Link href={{ pathname: '/lega/[idLega]', params: { idLega: lega.id } }}>
              <ThemedText type="link">{lega.nome}</ThemedText>
            </Link>
          </View>
        ))
      )}
      </>}
    </LegheBoundary>
  );
}
