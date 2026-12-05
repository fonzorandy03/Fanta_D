import type { PropsWithChildren } from 'react';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { stili } from './formLogin.stili';

export function ModuloRecupero({ titolo, children }: PropsWithChildren<{ titolo: string }>) {
  return (
    <SafeAreaView style={stili.schermata}>
      <ScrollView contentContainerStyle={stili.contenuto} keyboardShouldPersistTaps="handled">
        <View style={stili.intestazione}>
          <Text style={stili.marchio}>Fanta<Text style={stili.accento}>D</Text></Text>
          <Text accessibilityRole="header" style={stili.titolo}>{titolo}</Text>
        </View>
        <View style={stili.modulo}>{children}</View>
        <Link href="/login" style={[stili.link, stili.piede]}>Torna all’accesso</Link>
      </ScrollView>
    </SafeAreaView>
  );
}

export function CampoRecupero({ etichetta, ...props }: TextInputProps & { etichetta: string }) {
  return (
    <View style={stili.campo}>
      <Text style={stili.etichetta}>{etichetta}</Text>
      <TextInput autoCapitalize="none" autoCorrect={false} {...props} accessibilityLabel={etichetta} style={stili.input} />
    </View>
  );
}

export function InviaRecupero({ titolo, occupato, onPress }: {
  titolo: string; occupato: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={titolo}
      accessibilityState={{ busy: occupato, disabled: occupato }} disabled={occupato}
      onPress={onPress} style={stili.pulsante}>
      {occupato ? <ActivityIndicator color="#FFFFFF" /> : <Text style={stili.testoPulsante}>{titolo}</Text>}
    </Pressable>
  );
}
