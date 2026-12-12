// Schermata "Squadra del cuore" (mockup FD-MU-3, UC-FD-04, card US_FD_31):
// elenco delle squadre di Serie D, una sola scelta, "Salva" in fondo.
// Serve al passo 2 della registrazione e, con US_FD_13, al profilo.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AutenticazioneControl } from '@/account/control/AutenticazioneControl';
import {
  GestioneSquadraControl,
  type EsitoSceltaSquadra,
  type Squadra,
} from '@/account/control/GestioneSquadraControl';
import {
  Avatar,
  EtichettaSezione,
  MessaggioErrore,
  PulsantePrincipale,
  PulsanteSecondario,
  RiquadroInfo,
  Scheda,
  Schermata,
} from '@/components/ui';
import { Tipografia } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Proprieta = {
  /** Al passo 2 della registrazione il sottotitolo indica il passo. */
  origine?: 'registrazione' | 'profilo';
  onIndietro?: () => void;
  onSalvata: () => void;
};

/** Sigla dell'avatar: "Virtus Valle" → "VV", "Solofra" → "SO". */
export function siglaSquadra(nome: string): string {
  const parole = nome.trim().split(/\s+/).filter(Boolean);
  const sigla = parole.length > 1 ? parole[0].charAt(0) + parole[1].charAt(0) : nome.trim().slice(0, 2);
  return sigla.toUpperCase();
}

export default function SceltaSquadraBoundary({ origine, onIndietro, onSalvata }: Proprieta) {
  const [caricamento, impostaCaricamento] = useState<EsitoSceltaSquadra>();
  const [tentativo, impostaTentativo] = useState(0);
  const [squadraId, impostaSquadraId] = useState<number>();
  const [errore, impostaErrore] = useState<string>();
  const [invio, impostaInvio] = useState(false);
  const invioInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    void GestioneSquadraControl.caricaSceltaSquadra().then((esito) => {
      if (!attivo) return;
      impostaCaricamento(esito);
      // 1.b2: la squadra già salvata compare selezionata
      if (esito.ok) impostaSquadraId(esito.squadraCuoreId);
    });
    return () => {
      attivo = false;
    };
  }, [tentativo]);

  const squadre = caricamento?.ok ? caricamento.squadre : [];

  async function salva() {
    if (invioInCorso.current || !caricamento?.ok) return;

    impostaErrore(undefined);
    invioInCorso.current = true;
    impostaInvio(true);
    try {
      const esito = await GestioneSquadraControl.salvaSquadraCuore(squadraId, squadre);
      if (esito.ok) onSalvata();
      else impostaErrore(esito.errore);
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  async function esci() {
    if (invioInCorso.current) return;
    invioInCorso.current = true;
    impostaInvio(true);
    impostaErrore(undefined);
    try {
      const esito = await AutenticazioneControl.esci();
      if (esito.ok) router.replace('/login');
      else impostaErrore(esito.errore);
    } finally {
      invioInCorso.current = false;
      impostaInvio(false);
    }
  }

  function contenuto() {
    if (!caricamento) return <ActivityIndicator accessibilityLabel="Caricamento squadre" />;

    if (!caricamento.ok) {
      return (
        <>
          <RiquadroInfo tono="errore">{caricamento.errore}</RiquadroInfo>
          <PulsanteSecondario
            etichetta="Riprova"
            tono="blu"
            onPress={() => {
              impostaCaricamento(undefined);
              impostaTentativo((valore) => valore + 1);
            }}
          />
        </>
      );
    }

    return (
      <>
        <EtichettaSezione testo="Squadre di Serie D" />
        <Scheda>
          <View accessibilityRole="radiogroup">
            {squadre.map((squadra, indice) => (
              <RigaSquadra
                key={squadra.id}
                squadra={squadra}
                prima={indice === 0}
                scelta={squadra.id === squadraId}
                disabilitata={invio}
                onPress={() => {
                  // US_FD_13: un secondo tocco deseleziona (4.a1 anche con una squadra salvata)
                  impostaSquadraId((attuale) => (attuale === squadra.id ? undefined : squadra.id));
                  impostaErrore(undefined);
                }}
              />
            ))}
          </View>
        </Scheda>
      </>
    );
  }

  return (
    <Schermata
      titolo="Squadra del cuore"
      sottotitolo={
        origine === 'registrazione'
          ? 'Passo 2 di 2: scegli la squadra da seguire'
          : 'Scegli la squadra da seguire'
      }
      onIndietro={onIndietro}
      piede={
        <>
          <PulsantePrincipale
            etichetta="Salva"
            caricamento={invio}
            disabilitato={invio || !caricamento?.ok}
            onPress={salva}
          />
          {origine === 'registrazione' && (
            <PulsanteSecondario etichetta="Esci" tono="blu" disabilitato={invio} onPress={esci} />
          )}
        </>
      }>
      <RiquadroInfo>
        Scegliendo la squadra del cuore avrai il calendario delle sue partite in casa, per andarla a
        vedere allo stadio.
      </RiquadroInfo>
      {contenuto()}
      {errore && <MessaggioErrore testo={errore} />}
    </Schermata>
  );
}

type PropRiga = {
  squadra: Squadra;
  prima: boolean;
  scelta: boolean;
  disabilitata: boolean;
  onPress: () => void;
};

function RigaSquadra({ squadra, prima, scelta, disabilitata, onPress }: PropRiga) {
  const tema = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={squadra.nome}
      accessibilityState={{ checked: scelta, disabled: disabilitata }}
      disabled={disabilitata}
      onPress={onPress}
      style={[
        stili.riga,
        !prima && [stili.separata, { borderTopColor: tema.bordo }],
        scelta && { backgroundColor: tema.primarioChiaro },
      ]}>
      <Avatar testo={siglaSquadra(squadra.nome)} tono={scelta ? 'blu' : 'grigio'} />
      <Text style={[stili.nome, { color: tema.testoForte }]}>{squadra.nome}</Text>
      <View style={[stili.pallino, { borderColor: scelta ? tema.primary : tema.bordoCasella }]}>
        {scelta && <View style={[stili.centro, { backgroundColor: tema.primary }]} />}
      </View>
    </Pressable>
  );
}

const stili = StyleSheet.create({
  riga: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  separata: { borderTopWidth: 1 },
  nome: { ...Tipografia.corpoForte, flex: 1 },
  pallino: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: { width: 10, height: 10, borderRadius: 5 },
});
