// Mese del calendario (FD-MU-20): intestazione con frecce, giorni della
// settimana da lunedì e una cella per giorno; i giorni con una partita in casa
// hanno un segno e un nome per i lettori di schermo. Sotto, l'elenco delle
// partite del mese. Non legge dati: li riceve già pronti.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icona, Scheda } from '@/components/ui';
import { Raggi, Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import {
  INTESTAZIONE_GIORNI,
  chiaveGiorno,
  costruisciGrigliaMese,
  dataEstesa,
  etichettaGiorno,
  nessunaPartita,
  nomeMese,
  raggruppaPerGiorno,
  stessoGiorno,
  type Mese,
  type PartitaInCasa,
} from '@/dati-sportivi/validazione/calendario';

type Proprieta = {
  squadra: string;
  mese: Mese;
  partite: PartitaInCasa[];
  inCaricamento?: boolean;
  oggi?: Date;
  onCambiaMese: (differenza: number) => void;
};

export function CalendarioMese({ squadra, mese, partite, inCaricamento, oggi = new Date(), onCambiaMese }: Proprieta) {
  const tema = useTheme();
  const griglia = costruisciGrigliaMese(mese);
  const perGiorno = raggruppaPerGiorno(partite);

  return (
    <Scheda style={stili.scheda} testID="calendario-mese">
      <View style={stili.testata}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mese precedente"
          onPress={() => onCambiaMese(-1)}
          style={[stili.freccia, { backgroundColor: tema.grigioRiquadro }]}>
          <Icona nome="indietro" colore={tema.testoForte} dimensione={18} />
        </Pressable>
        <Text accessibilityRole="header" style={[stili.mese, { color: tema.testoForte }]}>
          {nomeMese(mese)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mese successivo"
          onPress={() => onCambiaMese(1)}
          style={[stili.freccia, { backgroundColor: tema.grigioRiquadro }]}>
          <Icona nome="avanti" colore={tema.testoForte} dimensione={18} />
        </Pressable>
      </View>

      <View style={stili.riga} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {INTESTAZIONE_GIORNI.map((lettera, indice) => (
          <Text key={indice} style={[stili.giornoSettimana, { color: tema.testoDebole }]}>{lettera}</Text>
        ))}
      </View>

      {griglia.map((settimana, indice) => (
        <View key={indice} style={stili.riga}>
          {settimana.map((cella) => {
            const delGiorno = perGiorno.get(chiaveGiorno(cella.data)) ?? [];
            const conPartita = cella.delMese && delGiorno.length > 0;
            const eOggi = stessoGiorno(cella.data, oggi);
            return (
              <View
                key={chiaveGiorno(cella.data)}
                testID={conPartita ? `giorno-con-partita-${cella.giorno}` : undefined}
                accessible={conPartita}
                accessibilityLabel={
                  conPartita ? etichettaGiorno(cella.data, delGiorno.map((p) => p.avversaria)) : undefined
                }
                style={[
                  stili.cella,
                  conPartita && { backgroundColor: tema.primarioChiaro },
                  eOggi && cella.delMese && { borderColor: tema.link, borderWidth: 1.5 },
                ]}>
                {cella.delMese && (
                  <>
                    <Text style={[stili.numero, { color: conPartita ? tema.link : tema.testoForte }]}>
                      {cella.giorno}
                    </Text>
                    {conPartita && <View style={[stili.punto, { backgroundColor: tema.accento }]} />}
                  </>
                )}
              </View>
            );
          })}
        </View>
      ))}

      <View style={stili.elenco}>
        {inCaricamento ? (
          <Text style={[stili.vuoto, { color: tema.testoDebole }]}>Caricamento…</Text>
        ) : partite.length === 0 ? (
          <Text style={[stili.vuoto, { color: tema.testoDebole }]}>{nessunaPartita(squadra)}</Text>
        ) : (
          partite.map((partita) => (
            <View key={partita.id} style={[stili.partita, { borderColor: tema.bordo }]}>
              <Text style={[stili.avversaria, { color: tema.testoForte }]}>
                {squadra} – {partita.avversaria}
              </Text>
              <Text style={[stili.data, { color: tema.testoDebole }]}>
                {dataEstesa(new Date(partita.dataOra))} · Giornata {partita.numeroGiornata}
              </Text>
            </View>
          ))
        )}
      </View>
    </Scheda>
  );
}

const stili = StyleSheet.create({
  scheda: { padding: 14, gap: 6 },
  testata: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  freccia: { width: 44, height: 44, borderRadius: Raggi.medio, alignItems: 'center', justifyContent: 'center' },
  mese: { ...Tipografia.corpoForte },
  riga: { flexDirection: 'row' },
  giornoSettimana: { flex: 1, textAlign: 'center', ...Tipografia.etichettaSezione },
  cella: {
    flex: 1,
    aspectRatio: 1,
    margin: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raggi.piccolo,
    borderWidth: 0,
    borderColor: 'transparent',
  },
  numero: { ...Tipografia.piccolo },
  punto: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  elenco: { gap: 8, marginTop: 8 },
  vuoto: { ...Tipografia.piccolo, textAlign: 'center', paddingVertical: 8 },
  partita: { borderTopWidth: 1, paddingTop: 8, gap: 2 },
  avversaria: { ...Tipografia.corpoForte },
  data: { ...Tipografia.piccolo },
});
