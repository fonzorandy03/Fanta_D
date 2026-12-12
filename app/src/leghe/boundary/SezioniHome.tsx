// Sezioni della Home sotto l'intestazione (mockup FD-MU-6): "Risultato della
// giornata", "Accesso rapido" e "Ultimi incontri della lega" (card US_FD_34).
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Avatar, Icona, MessaggioErrore, Scheda, Tessera, TitoloSezione } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { CalendarioCasalingo } from '@/dati-sportivi/boundary/useCalendarioCasalingo';
import type { DatiGiornate, Sezione } from '@/leghe/control/DashboardHomeControl';
import { MESSAGGI_HOME } from '@/leghe/validazione/dashboardHome';
import { formattaPunti } from '@/punteggi/validazione/calcoloGiornata';
import { siglaSquadra } from '@/schede/boundary/formattazionePartita';

import { stiliHome as stili } from './home.stili';

type ProprietaGiornate = {
  /** null quando non c'è una lega attiva. */
  giornate: Sezione<DatiGiornate> | null | undefined;
  girone?: string;
  onRiprova: () => void;
};

/** Caricamento, errore o messaggio dentro la scheda di una sezione. */
function StatoSezione({ giornate, vuoto, onRiprova }: {
  giornate: ProprietaGiornate['giornate'];
  vuoto: string;
  onRiprova: () => void;
}) {
  const tema = useTheme();
  let corpo: ReactNode;
  if (giornate === undefined) corpo = <ActivityIndicator accessibilityLabel="Caricamento risultati" />;
  else if (giornate === null) corpo = <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>{MESSAGGI_HOME.scegliLega}</Text>;
  else if (giornate.stato === 'errore') {
    corpo = (
      <>
        <MessaggioErrore testo={giornate.messaggio} />
        <Pressable accessibilityRole="button" onPress={onRiprova}>
          <ThemedText type="link">Riprova</ThemedText>
        </Pressable>
      </>
    );
  } else corpo = <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>{vuoto}</Text>;
  return <Scheda style={stili.statoScheda}>{corpo}</Scheda>;
}

export function RisultatoDellaGiornata({ giornate, girone, onRiprova }: ProprietaGiornate) {
  const tema = useTheme();
  const risultato = giornate?.stato === 'pronta' ? giornate.dati.risultato : null;

  const vediClassifica = (
    <Link href="/classifica" asChild>
      <Pressable accessibilityRole="link">
        <Text style={[stili.link, { color: tema.link }]}>Vedi classifica</Text>
      </Pressable>
    </Link>
  );

  return (
    <View style={stili.sezione}>
      <TitoloSezione testo="Risultato della giornata" destra={vediClassifica} />
      {!risultato ? (
        <StatoSezione giornate={giornate} vuoto={MESSAGGI_HOME.nessunaGiornata} onRiprova={onRiprova} />
      ) : (
        <Scheda style={stili.schedaRisultato}>
          <View style={stili.rigaGiornata}>
            <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>
              {girone ? `Giornata ${risultato.numeroGiornata} · ${girone}` : `Giornata ${risultato.numeroGiornata}`}
            </Text>
            <View style={stili.pubblicati}>
              <View style={[stili.pallino, { backgroundColor: tema.accento }]} />
              <Text style={[stili.link, { color: tema.accentoTesto }]}>Punteggi pubblicati</Text>
            </View>
          </View>
          <View
            accessible
            accessibilityLabel={`${risultato.squadraCasa} ${risultato.golCasa}, ${risultato.squadraOspite} ${risultato.golOspite}, risultato finale`}
            style={stili.rigaRisultato}>
            <View style={stili.squadraRisultato}>
              <Avatar testo={siglaSquadra(risultato.squadraCasa)} tono="blu" dimensione={44} />
              <Text style={[stili.nomeSquadraRisultato, { color: tema.testoForte }]}>{risultato.squadraCasa}</Text>
            </View>
            <View style={stili.punteggio}>
              <Text style={[stili.risultato, { color: tema.testoForte }]}>
                {risultato.golCasa} — {risultato.golOspite}
              </Text>
              <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>Risultato finale</Text>
            </View>
            <View style={stili.squadraRisultato}>
              <Avatar testo={siglaSquadra(risultato.squadraOspite)} tono="arancione" dimensione={44} />
              <Text style={[stili.nomeSquadraRisultato, { color: tema.testoForte }]}>{risultato.squadraOspite}</Text>
            </View>
          </View>
          <Link href={{ pathname: '/scheda/[id]/punteggio', params: { id: risultato.idScheda } }} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`La tua scheda, ${formattaPunti(risultato.puntiScheda)} punti`}
              style={({ pressed }) => [stili.rigaScheda, { backgroundColor: tema.sfondo }, pressed && { opacity: 0.85 }]}>
              <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>La tua scheda</Text>
              <View style={stili.puntiScheda}>
                <Text style={[stili.titoloTessera, { color: tema.link }]}>{formattaPunti(risultato.puntiScheda)} pt</Text>
                <Icona nome="avanti" colore={tema.link} dimensione={16} />
              </View>
            </Pressable>
          </Link>
        </Scheda>
      )}
    </View>
  );
}

type ProprietaAccesso = {
  /** false se nessuna lega è attiva: Schede e Classifica chiedono di sceglierla. */
  legaAttiva: boolean;
  giornataInCorso: number | null;
  /** calendario delle partite casalinghe (US_FD_09): dà il nome della squadra del cuore */
  calendario: CalendarioCasalingo;
};

export function AccessoRapido({ legaAttiva, giornataInCorso, calendario }: ProprietaAccesso) {
  const schede = !legaAttiva ? 'Scegli la lega' : giornataInCorso !== null ? `Giornata ${giornataInCorso}` : 'Di lega';
  const inCasa = calendario.stato === 'pronto'
    ? calendario.squadra.nome
    : calendario.stato === 'senza_squadra' ? 'Scegli la squadra' : undefined;

  return (
    <View style={stili.sezione}>
      <TitoloSezione testo="Accesso rapido" />
      <View style={stili.tessere}>
        <Tessera icona="schede" titolo="Schede" descrizione={schede} href="/schede" />
        <Tessera icona="classifica" titolo="Classifica" descrizione={legaAttiva ? 'Di lega' : 'Scegli la lega'} href="/classifica" />
        {/* il calendario completo delle partite in casa (US_FD_09) */}
        <Tessera icona="calendario" tono="arancione" titolo="In casa" descrizione={inCasa} href="/partite-in-casa" />
      </View>
    </View>
  );
}

export function UltimiIncontri({ giornate, onRiprova }: Omit<ProprietaGiornate, 'girone'>) {
  const tema = useTheme();
  const ultimi = giornate?.stato === 'pronta' ? giornate.dati.ultimi : [];

  return (
    <View style={stili.sezione}>
      <TitoloSezione testo="Ultimi incontri della lega" />
      {ultimi.length === 0 ? (
        <StatoSezione giornate={giornate} vuoto={MESSAGGI_HOME.nessunaGiornata} onRiprova={onRiprova} />
      ) : (
        <Scheda style={stili.schedaIncontri}>
          {ultimi.map((incontro) => (
            <View
              key={incontro.numeroGiornata}
              accessible
              accessibilityLabel={`Giornata ${incontro.numeroGiornata}, ${formattaPunti(incontro.punti)} punti`}
              style={[stili.incontro, { backgroundColor: tema.sfondo }]}>
              <Text style={[stili.testoDebole, { color: tema.testoDebole }]}>Giornata {incontro.numeroGiornata}</Text>
              <Text style={[stili.puntiIncontro, { color: tema.testoForte }]}>{formattaPunti(incontro.punti)}</Text>
            </View>
          ))}
        </Scheda>
      )}
    </View>
  );
}
