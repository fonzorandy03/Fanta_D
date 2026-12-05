const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

// Per esempio "dom 15 nov · 14:30", nel fuso orario del dispositivo.
export function formattaDataOra(dataOra: string): string {
  const data = new Date(dataOra);
  const orario = [data.getHours(), data.getMinutes()]
    .map((numero) => String(numero).padStart(2, '0'))
    .join(':');
  return `${GIORNI[data.getDay()]} ${data.getDate()} ${MESI[data.getMonth()]} · ${orario}`;
}

const GIORNI_ESTESI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI_ESTESI = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
];

// Per esempio "sabato 14 novembre alle 15:00", nel fuso orario del dispositivo.
export function formattaMomentoEsteso(dataOra: string): string {
  const data = new Date(dataOra);
  const orario = [data.getHours(), data.getMinutes()]
    .map((numero) => String(numero).padStart(2, '0'))
    .join(':');
  return `${GIORNI_ESTESI[data.getDay()]} ${data.getDate()} ${MESI_ESTESI[data.getMonth()]} alle ${orario}`;
}

// Per esempio "+3 gol" o "+2,5 gol"
export function formattaBonusGol(bonus: number): string {
  return `+${String(bonus).replace('.', ',')} gol`;
}

export function siglaSquadra(nome: string): string {
  const parole = nome.trim().split(/\s+/);
  const sigla = parole.length > 1 ? parole[0][0] + parole[1][0] : parole[0].slice(0, 2);
  return sigla.toUpperCase();
}
