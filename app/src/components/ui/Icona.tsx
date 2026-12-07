// Icone dei mockup: SF Symbols su iOS, Material Symbols su Android e web
// (libreria expo-symbols, già presente). Un'icona da sola non ha testo: chi
// la usa dentro un pulsante deve dare al pulsante un'accessibilityLabel.
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

const ICONE = {
  home: { ios: 'house', android: 'home', web: 'home' },
  leghe: { ios: 'trophy', android: 'emoji_events', web: 'emoji_events' },
  schede: { ios: 'list.clipboard', android: 'assignment', web: 'assignment' },
  classifica: { ios: 'list.bullet', android: 'format_list_bulleted', web: 'format_list_bulleted' },
  profilo: { ios: 'person', android: 'person', web: 'person' },
  indietro: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  avanti: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  campanella: { ios: 'bell', android: 'notifications', web: 'notifications' },
  posta: { ios: 'envelope', android: 'mail', web: 'mail' },
  persone: { ios: 'person.2', android: 'group', web: 'group' },
  calendario: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  calcolatrice: { ios: 'plus.forwardslash.minus', android: 'calculate', web: 'calculate' },
  lucchetto: { ios: 'lock', android: 'lock', web: 'lock' },
  matita: { ios: 'pencil', android: 'edit', web: 'edit' },
  spunta: { ios: 'checkmark', android: 'check', web: 'check' },
  avviso: { ios: 'exclamationmark.circle', android: 'error', web: 'error' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  esci: {
    ios: 'rectangle.portrait.and.arrow.right',
    android: 'logout',
    web: 'logout',
  },
  piu: { ios: 'plus', android: 'add', web: 'add' },
  meno: { ios: 'minus', android: 'remove', web: 'remove' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type NomeIcona = keyof typeof ICONE;

type Proprieta = { nome: NomeIcona; colore: string; dimensione?: number };

/** Decorativa: lo schermo di lettura la salta, il significato lo dà il testo accanto. */
export function Icona({ nome, colore, dimensione = 20 }: Proprieta) {
  return (
    <SymbolView
      name={ICONE[nome]}
      tintColor={colore}
      size={dimensione}
      weight="medium"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
