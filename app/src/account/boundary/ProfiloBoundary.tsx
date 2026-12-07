import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import SquadraCuoreProfilo from '@/account/boundary/SquadraCuoreProfilo';
import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import type { Profilo } from '@/account/dao/profiloDao';
import { CampoTesto, MessaggioErrore, PulsantePrincipale, PulsanteSecondario, RiquadroInfo, Schermata } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

export default function ProfiloBoundary() {
  const tema = useTheme();
  const inCorso = useRef(false);
  const [operazione, impostaOperazione] = useState<'salva' | 'esci'>();
  const [profilo, impostaProfilo] = useState<Profilo>();
  const [nomeUtente, impostaNome] = useState('');
  const [email, impostaEmail] = useState('');
  const [password, impostaPassword] = useState('');
  const [conferma, impostaConferma] = useState(false);
  const [tentativo, impostaTentativo] = useState(0);
  const [caricamento, impostaCaricamento] = useState(true);
  const [errore, impostaErrore] = useState<string>();
  const [avviso, impostaAvviso] = useState<string>();

  useEffect(() => {
    let attivo = true;
    void GestioneProfiloControl.caricaProfilo().then((esito) => {
      if (!attivo) return;
      if (esito.ok) {
        impostaProfilo(esito.dati);
        impostaNome(esito.dati.nomeUtente);
        impostaEmail(esito.dati.email);
      } else {
        impostaErrore(esito.errore);
      }
      impostaCaricamento(false);
    });
    return () => { attivo = false; };
  }, [tentativo]);

  function ricarica() {
    impostaErrore(undefined);
    impostaAvviso(undefined);
    impostaCaricamento(true);
    impostaTentativo((numero) => numero + 1);
  }

  async function salva() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaOperazione('salva');
    impostaConferma(false);
    impostaErrore(undefined);
    impostaAvviso(undefined);

    try {
      const esito = await GestioneProfiloControl.salvaProfilo({ nomeUtente, email, password }, profilo?.id);
      if (esito.dati) {
        impostaProfilo(esito.dati);
        impostaNome(esito.dati.nomeUtente);
        impostaEmail(esito.dati.email);
        impostaPassword('');
      }
      if (esito.ok) {
        impostaAvviso('Profilo salvato');
      } else {
        impostaErrore(esito.errore);
        if (esito.ricarica) {
          impostaProfilo(undefined);
          impostaPassword('');
          impostaAvviso('Ricarica il profilo per verificare quali dati sono stati salvati.');
        } else if (esito.parziale) {
          impostaAvviso('Il nome utente è stato salvato. Controlla gli altri dati prima di riprovare.');
        }
      }
    } finally {
      inCorso.current = false;
      impostaOperazione(undefined);
    }
  }

  async function esci() {
    if (inCorso.current) return;
    inCorso.current = true;
    impostaOperazione('esci');
    impostaErrore(undefined);
    impostaAvviso(undefined);

    try {
      const esito = await AutenticazioneControl.esci();
      if (!esito.ok) impostaErrore(esito.errore);
    } finally {
      inCorso.current = false;
      impostaOperazione(undefined);
    }
  }

  const occupato = operazione !== undefined || conferma;
  const campi = [
    { nome: 'Nome utente', valore: nomeUtente, aggiorna: impostaNome, autocomplete: 'username' },
    { nome: 'Email', valore: email, aggiorna: impostaEmail, autocomplete: 'email' },
    { nome: 'Nuova password (facoltativa)', valore: password, aggiorna: impostaPassword, autocomplete: 'new-password' },
  ] as const;

  return (
    <Schermata titolo="Profilo" sottotitolo="Modifica le informazioni del tuo account">
      {caricamento && <Text accessibilityLiveRegion="polite" style={{ color: tema.testoDebole }}>Caricamento del profilo…</Text>}

      {profilo && !caricamento && campi.map((campo) => (
        <CampoTesto
          key={campo.nome}
          etichetta={campo.nome}
          autoComplete={campo.autocomplete}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!occupato}
          keyboardType={campo.autocomplete === 'email' ? 'email-address' : 'default'}
          secureTextEntry={campo.autocomplete === 'new-password'}
          value={campo.valore}
          onChangeText={campo.aggiorna}
        />
      ))}
      {profilo?.emailInAttesa && (
        <RiquadroInfo>Email in attesa di conferma: {profilo.emailInAttesa}</RiquadroInfo>
      )}
      {profilo && !caricamento && <SquadraCuoreProfilo />}
      {errore && <MessaggioErrore testo={errore} />}
      {avviso && <RiquadroInfo>{avviso}</RiquadroInfo>}

      {profilo && !caricamento && !conferma && (
        <PulsantePrincipale
          etichetta={operazione === 'salva' ? 'Salvataggio…' : 'Salva modifiche'}
          disabilitato={occupato}
          onPress={() => impostaConferma(true)}
        />
      )}
      {conferma && (
        <>
          <Text style={{ color: tema.testoForte, fontWeight: '600', fontSize: 14 }}>
            Confermi le modifiche al profilo?
          </Text>
          <PulsantePrincipale etichetta="Conferma modifiche" onPress={salva} />
          <PulsanteSecondario etichetta="Annulla" onPress={() => impostaConferma(false)} />
        </>
      )}
      {!profilo && !caricamento && (
        <PulsanteSecondario etichetta="Ricarica profilo" disabilitato={occupato} onPress={ricarica} />
      )}

      <PulsanteSecondario etichetta="Segnala un problema" href="/segnalazione" icona="avviso" tono="blu" />
      <PulsanteSecondario
        icona="esci"
        etichetta={operazione === 'esci' ? 'Uscita in corso…' : 'Logout'}
        disabilitato={occupato}
        onPress={esci}
      />
    </Schermata>
  );
}
