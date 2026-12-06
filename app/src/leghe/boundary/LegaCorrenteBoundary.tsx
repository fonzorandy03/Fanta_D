// Schede e Classifica della barra: portano alla lega aperta per ultima (o
// all'unica lega dell'utente); se le leghe sono più d'una e nessuna è aperta,
// prima si sceglie la lega.
import { Redirect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { EtichettaSezione } from '@/components/ui';
import { useLegaCorrente } from '@/hooks/use-lega-corrente';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ListaLeghe, RigaLega } from '@/leghe/boundary/ListaLeghe';
import { scegliLegaAttiva } from '@/leghe/validazione/legaAttiva';

type Proprieta = { sezione: 'schede' | 'classifica' };

export default function LegaCorrenteBoundary({ sezione }: Proprieta) {
  const { idLega } = useLegaCorrente();
  const titolo = sezione === 'schede' ? 'Schede' : 'Classifica';
  const percorso = sezione === 'schede' ? '/lega/[idLega]/schede' : '/lega/[idLega]/classifica';

  return (
    <LegheBoundary titolo={titolo}>
      {(leghe) => {
        if (leghe.length === 0) return <ListaLeghe leghe={leghe} />;
        const attiva = scegliLegaAttiva(leghe, idLega);
        if (attiva) return <Redirect href={{ pathname: percorso, params: { idLega: attiva.id } }} />;

        return (
          <>
            <EtichettaSezione testo="Scegli la lega" />
            <ThemedText>Di quale lega vuoi vedere {sezione === 'schede' ? 'le schede' : 'la classifica'}?</ThemedText>
            {leghe.map((lega) => <RigaLega key={lega.id} lega={lega} percorso={percorso} />)}
          </>
        );
      }}
    </LegheBoundary>
  );
}
