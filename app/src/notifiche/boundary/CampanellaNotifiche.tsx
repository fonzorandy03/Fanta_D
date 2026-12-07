import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icona } from '@/components/ui/Icona';
import { Raggi } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { GestioneNotificheControl } from '@/notifiche/control/GestioneNotificheControl';

export function CampanellaNotifiche() {
  const tema = useTheme();
  const [numero, impostaNumero] = useState(0);

  useEffect(() => {
    let attivo = true;
    void GestioneNotificheControl.contaNonLette().then((esito) => {
      if (attivo && esito.ok) impostaNumero(esito.dati);
    });
    return () => { attivo = false; };
  }, []);

  const etichetta = numero > 0 ? `Notifiche, non lette: ${numero}` : 'Notifiche';
  return (
    <Link href="/notifiche" asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={etichetta} style={stili.pulsante}>
        <Icona nome="campanella" colore={tema.testoSuIntestazione} />
        {numero > 0 && <View testID="notifiche-non-lette" style={[stili.pallino, { backgroundColor: tema.accento }]} />}
      </Pressable>
    </Link>
  );
}

const stili = StyleSheet.create({
  pulsante: {
    width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: Raggi.medio, backgroundColor: 'rgba(255,255,255,0.15)',
  },
  pallino: { position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: 4 },
});
