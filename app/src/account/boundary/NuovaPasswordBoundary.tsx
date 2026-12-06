import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';

import { RecuperoCredenzialiControl } from '@/account/control/RecuperoCredenzialiControl';

import { stili } from './formLogin.stili';
import { CampoRecupero, InviaRecupero, ModuloRecupero } from './ModuloRecupero';

export default function NuovaPasswordBoundary() {
  const { code, sb_flow_id } = useLocalSearchParams<{ code?: string; sb_flow_id?: string }>();
  const codice = typeof code === 'string' ? code : undefined;
  const flusso = typeof sb_flow_id === 'string' ? sb_flow_id : undefined;
  return <ModuloNuovaPassword key={JSON.stringify([codice, flusso])} codice={codice} flusso={flusso} />;
}

function ModuloNuovaPassword({ codice, flusso }: { codice?: string; flusso?: string }) {
  const [verifica, impostaVerifica] = useState<Awaited<ReturnType<typeof RecuperoCredenzialiControl.apriLink>>>();
  const verificaInCorso = useRef<ReturnType<typeof RecuperoCredenzialiControl.apriLink> | null>(null);
  const [password, impostaPassword] = useState('');
  const [conferma, impostaConferma] = useState('');
  const [errore, impostaErrore] = useState<string>();
  const [occupato, impostaOccupato] = useState(false);
  const [salvata, impostaSalvata] = useState(false);
  const inCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    verificaInCorso.current ??= RecuperoCredenzialiControl.apriLink(codice, flusso);
    void verificaInCorso.current.then((esito) => { if (attivo) impostaVerifica(esito); });
    return () => { attivo = false; };
  }, [codice, flusso]);

  async function salva() {
    if (inCorso.current || !verifica?.ok) return;
    inCorso.current = true;
    impostaOccupato(true);
    impostaErrore(undefined);
    try {
      const esito = await RecuperoCredenzialiControl.impostaNuovaPassword(password, conferma);
      if (!esito.ok) {
        impostaErrore(esito.errore);
        return;
      }
      impostaPassword('');
      impostaConferma('');
      impostaSalvata(true);
    } finally {
      inCorso.current = false;
      impostaOccupato(false);
    }
  }

  return (
    <ModuloRecupero titolo="Nuova password">
      {!verifica ? <ActivityIndicator accessibilityLabel="Verifica del link" /> : !verifica.ok ? (
        <>
          <Text accessibilityRole="alert" style={stili.testoErrore}>{verifica.errore}</Text>
          <Link href="/recupero-credenziali" style={stili.link}>Richiedi un nuovo link</Link>
        </>
      ) : salvata ? <Text accessibilityLiveRegion="polite">Password aggiornata. Ora puoi accedere.</Text> : (
        <>
          <CampoRecupero etichetta="Nuova password" value={password} onChangeText={impostaPassword}
            autoComplete="new-password" secureTextEntry editable={!occupato} />
          <CampoRecupero etichetta="Conferma password" value={conferma} onChangeText={impostaConferma}
            autoComplete="new-password" secureTextEntry editable={!occupato} />
          {errore && <Text accessibilityRole="alert" style={stili.testoErrore}>{errore}</Text>}
          <InviaRecupero titolo="Salva password" occupato={occupato} onPress={() => void salva()} />
        </>
      )}
    </ModuloRecupero>
  );
}
