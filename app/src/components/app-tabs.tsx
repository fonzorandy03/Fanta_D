import { Tabs } from 'expo-router/js-tabs';

import BarraAccessoRapido from '@/components/barra-accesso-rapido';

// Le voci della barra sono le cinque schermate principali. Le pagine di una
// lega (pagina, schede, classifica) stanno nello stesso navigatore ma non hanno
// una voce propria: restano sotto la barra. Le schermate di modifica a tutto
// schermo (crea lega, scheda, invito, partecipanti, partite, calcolo) stanno
// fuori da (tabs), nello Stack radice, quindi la barra non compare.
export default function AppTabs() {
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{ headerShown: false }}
      tabBar={() => <BarraAccessoRapido />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="leghe" />
      <Tabs.Screen name="schede" />
      <Tabs.Screen name="classifica" />
      <Tabs.Screen name="profilo" />
      <Tabs.Screen name="lega/[idLega]/index" />
      <Tabs.Screen name="lega/[idLega]/schede" />
      <Tabs.Screen name="lega/[idLega]/classifica" />
    </Tabs>
  );
}
