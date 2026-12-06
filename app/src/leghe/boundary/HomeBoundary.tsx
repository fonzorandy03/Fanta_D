// Home (FD-MU-6): saluto, prossima partita in casa della squadra del cuore,
// "Accesso rapido", "Partite in casa" (US_FD_09) e "Le mie leghe". Del mockup
// c'è solo ciò che ha dati veri: il risultato della giornata e gli ultimi
// incontri non esistono ancora.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import { TitoloSezione, Tessera } from '@/components/ui';
import { ProssimaPartitaInCasa } from '@/dati-sportivi/boundary/ProssimaPartitaInCasa';
import { SezioneCalendarioHome } from '@/dati-sportivi/boundary/SezioneCalendarioHome';
import { useCalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import { useLegaCorrente } from '@/hooks/use-lega-corrente';
import { LegheBoundary } from '@/leghe/boundary/LegheBoundary';
import { ListaLeghe } from '@/leghe/boundary/ListaLeghe';
import type { LegaUtente } from '@/leghe/control/ConsultazioneLegaControl';
import { scegliLegaAttiva } from '@/leghe/validazione/legaAttiva';

export default function HomeBoundary() {
  const [nomeUtente, impostaNome] = useState<string>();
  // la Home resta montata tra le tab: il calendario si aggiorna da solo
  const calendario = useCalendarioCasalingo();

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
      notifiche
      soprattitolo={nomeUtente ? `Ciao, ${nomeUtente}` : 'Ciao'}
      nellIntestazione={<ProssimaPartitaInCasa calendario={calendario} />}>
      {(leghe) => <ContenutoHome leghe={leghe} calendario={calendario} />}
    </LegheBoundary>
  );
}

function ContenutoHome({ leghe, calendario }: { leghe: LegaUtente[]; calendario: ReturnType<typeof useCalendarioCasalingo> }) {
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
            <Tessera
              icona="calendario"
              titolo="In casa"
              descrizione="Calendario partite"
              href="/partite-in-casa"
            />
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
      <SezioneCalendarioHome calendario={calendario} onRiprova={calendario.riprova} />
      <ListaLeghe leghe={leghe} titolo="Le mie leghe" />
    </>
  );
}

const stili = StyleSheet.create({
  tessere: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
