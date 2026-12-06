// Home (FD-MU-6): saluto, "Accesso rapido" e "Le mie leghe". Del mockup c'è solo
// ciò che ha dati veri: prossima partita, risultato della giornata e ultimi
// incontri non esistono ancora.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import { TitoloSezione, Tessera } from '@/components/ui';
import { useLegaCorrente } from '@/hooks/use-lega-corrente';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ListaLeghe } from '@/leghe/boundary/ListaLeghe';
import type { LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';
import { scegliLegaAttiva } from '@/leghe/validazione/legaAttiva';

export default function HomeBoundary() {
  const [nomeUtente, impostaNome] = useState<string>();

  useEffect(() => {
    let attivo = true;
    void GestioneProfiloControl.caricaProfilo().then((esito) => {
      if (attivo && esito.ok) impostaNome(esito.dati.nomeUtente);
    });
    return () => { attivo = false; };
  }, []);

  return (
    <LegheBoundary
      titolo="Il fantacalcio della Serie D"
      soprattitolo={nomeUtente ? `Ciao, ${nomeUtente}` : 'Ciao'}>
      {(leghe) => <ContenutoHome leghe={leghe} />}
    </LegheBoundary>
  );
}

function ContenutoHome({ leghe }: { leghe: LegaUtente[] }) {
  const { idLega } = useLegaCorrente();
  const attiva = scegliLegaAttiva(leghe, idLega);

  return (
    <>
      {leghe.length > 0 && (
        <>
          <TitoloSezione testo="Accesso rapido" />
          <View style={stili.tessere}>
            <Tessera icona="schede" titolo="Schede" descrizione={attiva?.nome ?? 'Scegli la lega'} href="/schede" />
            <Tessera icona="classifica" titolo="Classifica" descrizione={attiva?.nome ?? 'Scegli la lega'} href="/classifica" />
            {attiva?.presidente && (
              <Tessera
                icona="lucchetto"
                tono="arancione"
                titolo="Gestione lega"
                descrizione="Solo Presidente"
                href={{ pathname: '/lega/[idLega]', params: { idLega: attiva.id } }}
              />
            )}
          </View>
        </>
      )}
      <ListaLeghe leghe={leghe} titolo="Le mie leghe" />
    </>
  );
}

const stili = StyleSheet.create({
  tessere: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
