// Avatar circolare con le iniziali. Decorativo: il nome sta sempre accanto.
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type Proprieta = {
  testo: string;
  tono?: 'grigio' | 'blu' | 'arancione';
  dimensione?: number;
};

/** Iniziale del nome di una persona: "mario.rossi92" → "M". */
export function inizialeDi(nome: string): string {
  return nome.trim().charAt(0).toUpperCase();
}

export function Avatar({ testo, tono = 'grigio', dimensione = 36 }: Proprieta) {
  const tema = useTheme();
  const sfondo = { grigio: tema.avatar, blu: tema.primary, arancione: tema.accento }[tono];

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        stili.avatar,
        { width: dimensione, height: dimensione, borderRadius: dimensione / 2, backgroundColor: sfondo },
      ]}>
      <Text style={[stili.testo, { fontSize: dimensione * 0.36 }]}>{testo}</Text>
    </View>
  );
}

const stili = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  testo: { color: '#FFFFFF', fontWeight: '800' },
});
