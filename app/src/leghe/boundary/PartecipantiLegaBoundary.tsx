// Sezione "Chi partecipa" della pagina della lega: dopo la creazione mostra il
// Presidente come unico partecipante (UC-FD-01 passo 6, card US_FD_03). La
// gestione dei partecipanti resta nella schermata "Partecipanti".
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar, EtichettaSezione, inizialeDi, MessaggioErrore, PulsanteSecondario, Scheda } from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import {
  PartecipantiLegaControl,
  type EsitoPartecipanti,
} from '@/leghe/control/PartecipantiLegaControl';

export function PartecipantiLegaBoundary({ idLega }: { idLega: string }) {
  const [esito, impostaEsito] = useState<EsitoPartecipanti>();
  const [tentativo, impostaTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;
    void PartecipantiLegaControl.consulta(idLega).then((risultato) => {
      if (attivo) impostaEsito(risultato);
    });
    return () => {
      attivo = false;
    };
  }, [idLega, tentativo]);

  if (!esito) return <ActivityIndicator accessibilityLabel="Caricamento partecipanti" />;

  if (!esito.ok) {
    return (
      <View style={stili.sezione}>
        <MessaggioErrore testo={esito.errore} />
        <PulsanteSecondario
          etichetta="Riprova"
          tono="blu"
          onPress={() => {
            impostaEsito(undefined);
            impostaTentativo((valore) => valore + 1);
          }}
        />
      </View>
    );
  }

  return (
    <View style={stili.sezione}>
      <EtichettaSezione testo={`Chi partecipa (${esito.membri.length})`} />
      {esito.membri.map((membro) => (
        <Scheda key={membro.id} style={stili.riga}>
          <Avatar testo={inizialeDi(membro.nomeUtente)} tono={membro.presidente ? 'blu' : 'grigio'} />
          {/* il testo resta quello di prima: "nome · ruolo" */}
          <ThemedText style={stili.nome}>
            {`${membro.nomeUtente} · ${membro.presidente ? 'Presidente di Lega' : 'Fanta-Allenatore'}`}
          </ThemedText>
        </Scheda>
      ))}
    </View>
  );
}

const stili = StyleSheet.create({
  sezione: { gap: 8 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  nome: { flex: 1, ...Tipografia.corpoForte },
});
