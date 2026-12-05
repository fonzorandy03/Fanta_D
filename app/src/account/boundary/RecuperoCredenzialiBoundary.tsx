import { useRef, useState } from 'react';
import { Text } from 'react-native';

import { CONFERMA_RECUPERO, RecuperoCredenzialiControl } from '@/account/control/RecuperoCredenzialiControl';

import { stili } from './formLogin.stili';
import { CampoRecupero, InviaRecupero, ModuloRecupero } from './ModuloRecupero';

export default function RecuperoCredenzialiBoundary() {
  const [email, impostaEmail] = useState('');
  const [errore, impostaErrore] = useState<string>();
  const [inviato, impostaInviato] = useState(false);
  const [occupato, impostaOccupato] = useState(false);
  const inCorso = useRef(false);

  async function richiedi() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaOccupato(true);
    impostaErrore(undefined);
    try {
      const esito = await RecuperoCredenzialiControl.richiediRecupero(email);
      if (esito.ok) impostaInviato(true);
      else impostaErrore(esito.errore);
    } finally {
      inCorso.current = false;
      impostaOccupato(false);
    }
  }

  return (
    <ModuloRecupero titolo="Recupero credenziali">
      {inviato ? <Text accessibilityLiveRegion="polite">{CONFERMA_RECUPERO}</Text> : (
        <>
          <CampoRecupero etichetta="Email" value={email} onChangeText={impostaEmail}
            keyboardType="email-address" autoComplete="email" editable={!occupato} />
          {errore && <Text accessibilityRole="alert" style={stili.testoErrore}>{errore}</Text>}
          <InviaRecupero titolo="Richiedi link" occupato={occupato} onPress={() => void richiedi()} />
        </>
      )}
    </ModuloRecupero>
  );
}
