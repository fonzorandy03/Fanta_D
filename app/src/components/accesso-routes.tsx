import { Redirect } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Button, StyleSheet, Text, View, useColorScheme } from 'react-native';

import type { TipoAccount } from '@/account/dao/accessoDao';
import { Colors, Spacing } from '@/constants/theme';
import { useSessione } from '@/hooks/use-sessione';

type Accesso = 'ospite' | TipoAccount;

const destinazioni = {
  ospite: '/login',
  standard: '/',
  amministratore: '/utenti',
} as const;

export default function AccessoRoutes({ accesso, children }: PropsWithChildren<{ accesso: Accesso }>) {
  const { stato, riprova } = useSessione();
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  if (stato === 'caricamento' || stato === 'errore') {
    return (
      <View style={[stili.stato, { backgroundColor: colors.background }]}>
        {stato === 'caricamento' ? (
          <ActivityIndicator accessibilityLabel="Verifica dell’account" color={colors.text} />
        ) : (
          <>
            <Text accessibilityRole="alert" style={{ color: colors.text }}>
              Impossibile verificare il tipo di account.
            </Text>
            <Button title="Riprova" onPress={riprova} />
          </>
        )}
      </View>
    );
  }

  if (stato !== accesso) return <Redirect href={destinazioni[stato]} />;
  return children;
}

const stili = StyleSheet.create({
  stato: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
});
