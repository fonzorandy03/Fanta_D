import { Link, useLocalSearchParams } from 'expo-router';

import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { PartecipantiLegaBoundary } from '@/leghe/boundary/PartecipantiLegaBoundary';
import { ThemedText } from '@/components/themed-text';

export default function PaginaLegaBoundary() {
  const { idLega } = useLocalSearchParams<{ idLega: string }>();

  return (
    <LegheBoundary titolo="Lega" idLega={idLega}>
      {([lega]) => lega ? (
        <>
          <ThemedText type="subtitle">{lega.nome}</ThemedText>
          <PartecipantiLegaBoundary idLega={lega.id} />
          {lega.presidente && (
            <>
              <Link href={{ pathname: '/lega/[idLega]/partecipanti', params: { idLega: lega.id } }}>
                <ThemedText type="link">Partecipanti</ThemedText>
              </Link>
              <Link href={{ pathname: '/lega/[idLega]/invita', params: { idLega: lega.id } }}>
                <ThemedText type="link">Invita utenti</ThemedText>
              </Link>
            </>
          )}
        </>
      ) : (
        <ThemedText>Lega non disponibile.</ThemedText>
      )}
    </LegheBoundary>
  );
}
