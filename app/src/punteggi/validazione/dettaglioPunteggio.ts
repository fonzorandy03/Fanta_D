// Testi e formati del dettaglio dei punteggi di una scheda (FD-RF-08, mockup
// FD-MU-16). I messaggi del server sono quelli della funzione
// dettaglio_punteggio_scheda.
export const MESSAGGI_DETTAGLIO = {
  soloPartecipanti: 'Solo i partecipanti della lega possono consultare i punteggi',
  nonPubblicati: 'I punteggi di questa giornata non sono ancora pubblicati',
  nonDisponibile: 'Dettaglio non disponibile. Riprova più tardi.',
  // lo stesso testo della scheda chiusa e non compilata (FD-MU-15)
  nonCompilata: 'Pronostico non inserito o calciatori non schierati.',
} as const;

const MENO = '−'; // U+2212, il segno meno tipografico

// "10,5", "0", "−0,5": virgola decimale e segno meno tipografico. I punti
// sono multipli di 0,5, quindi non serve arrotondare.
export function formattaPuntiDettaglio(punti: number): string {
  const testo = String(Math.abs(punti)).replace('.', ',');
  return punti < 0 ? `${MENO}${testo}` : testo;
}

// Come sopra, con il "+" davanti ai positivi: "+5", "+3", "0", "−0,5".
export function formattaPuntiConSegno(punti: number): string {
  const testo = formattaPuntiDettaglio(punti);
  return punti > 0 ? `+${testo}` : testo;
}

export type SegnoPunti = 'positivo' | 'negativo' | 'zero';

export function segnoDeiPunti(punti: number): SegnoPunti {
  if (punti > 0) return 'positivo';
  return punti < 0 ? 'negativo' : 'zero';
}

// Perché un calciatore ha preso quei punti: "Gol", "Ammonizione", "2 gol",
// "2 gol · 1 ammonizione", oppure "—" se non ha fatto niente.
export function motivoCalciatore(gol: number, ammonizioni: number): string {
  const nomeAmmonizioni = ammonizioni === 1 ? 'ammonizione' : 'ammonizioni';

  if (gol > 0 && ammonizioni > 0) return `${gol} gol · ${ammonizioni} ${nomeAmmonizioni}`;
  if (gol > 0) return gol === 1 ? 'Gol' : `${gol} gol`;
  if (ammonizioni > 0) return ammonizioni === 1 ? 'Ammonizione' : `${ammonizioni} ${nomeAmmonizioni}`;
  return '—';
}

export function sottotitoloDettaglio(casa: string, ospite: string, giornata: number): string {
  return `${casa} – ${ospite} · Giornata ${giornata}`;
}

// Sotto "Pronostico risultato esatto": il pronostico e, se è sbagliato, il
// risultato reale. Per esempio "Roccalbese 2 – 1 Fontebella" (esatto) o
// "Roccalbese 1 – 0 Fontebella · risultato reale 2 – 1".
export function descrizionePronostico(
  casa: string,
  ospite: string,
  pronostico: { golCasa: number; golOspite: number },
  reale: { golCasa: number; golOspite: number },
): string {
  const scritto = `${casa} ${pronostico.golCasa} – ${pronostico.golOspite} ${ospite}`;
  const esatto = pronostico.golCasa === reale.golCasa && pronostico.golOspite === reale.golOspite;
  return esatto ? scritto : `${scritto} · risultato reale ${reale.golCasa} – ${reale.golOspite}`;
}

export function notaRegolamento(bonusGol: number, malusAmmonizione: number): string {
  return `Punti assegnati secondo il regolamento della lega: Gol ${formattaPuntiConSegno(bonusGol)}, Ammonizione ${formattaPuntiConSegno(malusAmmonizione)}.`;
}
