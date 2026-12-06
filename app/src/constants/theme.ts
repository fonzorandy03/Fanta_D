/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    primary: '#1F5F99',
    danger: '#B3261E',
    textOnAction: '#FFFFFF',
    // Mockup (FD-MU-1…20): pagina grigia, schede bianche con bordo sottile
    sfondo: '#F4F6F9',
    superficie: '#FFFFFF',
    bordo: '#DCE1E8',
    testoForte: '#2E323B',
    testoDebole: '#5A6270',
    link: '#1F5F99',
    primarioPremuto: '#174A78',
    primarioChiaro: '#E4EDF6',
    accento: '#F78A1E',
    accentoChiaro: '#FEF0E2',
    accentoTesto: '#8A4300',
    avvisoTesto: '#7A3C00',
    accentoSuAccento: '#2E323B',
    pericoloChiaro: '#FBE9E7',
    pericoloSfondoBlocco: '#FFFBFA',
    grigioRiquadro: '#ECEFF3',
    bordoCasella: '#9AA3B0',
    bordoCasellaSpenta: '#C3CBD6',
    intestazioneDa: '#1F5F99',
    intestazioneA: '#0F2F52',
    testoSuIntestazione: '#FFFFFF',
    sottotitoloIntestazione: '#C9D8EA',
    successo: '#2E7D32',
    successoChiaro: '#E3F3E5',
    neutroChiaro: '#E9ECF1',
    avatar: '#7B8494',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    primary: '#1F5F99',
    danger: '#B3261E',
    textOnAction: '#FFFFFF',
    sfondo: '#0E1116',
    superficie: '#1A1D23',
    bordo: '#2E333C',
    testoForte: '#F1F3F6',
    testoDebole: '#AEB4BE',
    link: '#7DB3E8',
    primarioPremuto: '#9CC4EE',
    primarioChiaro: '#1B2D44',
    accento: '#F78A1E',
    accentoChiaro: '#3A2A1A',
    accentoTesto: '#FFC58A',
    avvisoTesto: '#FFC58A',
    accentoSuAccento: '#2E323B',
    pericoloChiaro: '#3F1F1D',
    pericoloSfondoBlocco: '#2A1716',
    grigioRiquadro: '#2A2F38',
    bordoCasella: '#6B7484',
    bordoCasellaSpenta: '#4A515D',
    intestazioneDa: '#1F5F99',
    intestazioneA: '#0F2F52',
    testoSuIntestazione: '#FFFFFF',
    sottotitoloIntestazione: '#C9D8EA',
    successo: '#7BC47F',
    successoChiaro: '#1D3321',
    neutroChiaro: '#2A2F38',
    avatar: '#6B7484',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Raggi degli angoli dei mockup. */
export const Raggi = {
  riquadro: 12,
  pulsante: 14,
  scheda: 16,
  intestazione: 26,
  // l'intestazione della Home (FD-MU-6) è più tondeggiante
  intestazioneHome: 30,
  pillola: 999,
  // nomi usati dai componenti di TK_FD_99
  piccolo: 8,
  medio: 12,
  grande: 16,
} as const;

/** Tipografia dei mockup; il carattere resta quello di sistema. */
export const Tipografia = {
  titoloSchermata: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  sottotitolo: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  titoloSezione: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  etichettaSezione: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6 },
  corpo: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  corpoForte: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  piccolo: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  piccoloForte: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  pulsante: { fontSize: 16, lineHeight: 20, fontWeight: '700' },
  pillola: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  errore: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
} as const;

