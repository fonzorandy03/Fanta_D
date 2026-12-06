// Calendario delle partite casalinghe della squadra del cuore (UC-FD-04,
// FD-RF-09, mockup FD-MU-6 e FD-MU-20). Funzioni pure: griglia del mese,
// date in italiano e messaggi. I nomi dei giorni e dei mesi sono scritti qui
// (senza Intl) così il risultato è lo stesso su ogni dispositivo; le date sono
// nel fuso orario del dispositivo.

export type PartitaInCasa = {
  id: number;
  numeroGiornata: number;
  // istante di inizio, in formato ISO
  dataOra: string;
  avversaria: string;
};

export type Mese = { anno: number; mese: number }; // mese da 0 (gennaio) a 11

export type CellaGiorno = { data: Date; giorno: number; delMese: boolean };

export const MESSAGGI_CALENDARIO = {
  senzaSquadra: 'Scegli la tua squadra del cuore per vedere le sue partite in casa',
  nonDisponibile: 'Calendario non disponibile. Riprova più tardi.',
} as const;

export function nessunaPartita(squadra: string): string {
  return `Nessuna partita in casa in programma per ${squadra}`;
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const GIORNI_BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
];
const MESI_BREVI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

// intestazione della vista mensile: la settimana inizia di lunedì
export const INTESTAZIONE_GIORNI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'] as const;

const due = (numero: number) => String(numero).padStart(2, '0');

export function ora(data: Date): string {
  return `${due(data.getHours())}:${due(data.getMinutes())}`;
}

/** "22 nov" */
export function dataBreve(data: Date): string {
  return `${data.getDate()} ${MESI_BREVI[data.getMonth()]}`;
}

/** "dom 22 novembre · 14:30" */
export function dataEstesa(data: Date): string {
  return `${GIORNI_BREVI[data.getDay()]} ${data.getDate()} ${MESI[data.getMonth()]} · ${ora(data)}`;
}

/** "GIO 22 NOV, 14:30" */
export function dataProssimaPartita(data: Date): string {
  return `${GIORNI_BREVI[data.getDay()]} ${data.getDate()} ${MESI_BREVI[data.getMonth()]}, ${ora(data)}`.toUpperCase();
}

/** "domenica 22 novembre, partita in casa contro Sarnese" (più partite: l'elenco) */
export function etichettaGiorno(data: Date, avversarie: string[]): string {
  const giorno = `${GIORNI[data.getDay()]} ${data.getDate()} ${MESI[data.getMonth()]}`;
  return avversarie.length === 0
    ? giorno
    : `${giorno}, partita in casa contro ${avversarie.join(' e ')}`;
}

/** "Novembre 2026" */
export function nomeMese({ anno, mese }: Mese): string {
  return `${MESI[mese].charAt(0).toUpperCase()}${MESI[mese].slice(1)} ${anno}`;
}

export function meseDi(data: Date): Mese {
  return { anno: data.getFullYear(), mese: data.getMonth() };
}

export function spostaMese({ anno, mese }: Mese, differenza: number): Mese {
  return meseDi(new Date(anno, mese + differenza, 1));
}

export function stessoMese(a: Mese, b: Mese): boolean {
  return a.anno === b.anno && a.mese === b.mese;
}

/** Dal primo giorno del mese (compreso) al primo del mese dopo (escluso). */
export function intervalloMese({ anno, mese }: Mese): { da: Date; a: Date } {
  return { da: new Date(anno, mese, 1), a: new Date(anno, mese + 1, 1) };
}

export function stessoGiorno(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function chiaveGiorno(data: Date): string {
  return `${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`;
}

/**
 * Le settimane del mese, ognuna di 7 giorni dal lunedì alla domenica; i giorni
 * dei mesi vicini che completano la prima e l'ultima settimana hanno delMese false.
 */
export function costruisciGrigliaMese({ anno, mese }: Mese): CellaGiorno[][] {
  const primo = new Date(anno, mese, 1);
  const spostamento = (primo.getDay() + 6) % 7; // lunedì = 0
  const giorniDelMese = new Date(anno, mese + 1, 0).getDate();
  const celle = Math.ceil((spostamento + giorniDelMese) / 7) * 7;

  const settimane: CellaGiorno[][] = [];
  for (let indice = 0; indice < celle; indice += 1) {
    const data = new Date(anno, mese, 1 - spostamento + indice);
    if (indice % 7 === 0) settimane.push([]);
    settimane[settimane.length - 1].push({
      data,
      giorno: data.getDate(),
      delMese: data.getMonth() === mese,
    });
  }
  return settimane;
}

/** Le partite raggruppate per giorno (chiave chiaveGiorno), già in ordine di orario. */
export function raggruppaPerGiorno(partite: readonly PartitaInCasa[]): Map<string, PartitaInCasa[]> {
  const gruppi = new Map<string, PartitaInCasa[]>();
  for (const partita of [...partite].sort((a, b) => a.dataOra.localeCompare(b.dataOra))) {
    const chiave = chiaveGiorno(new Date(partita.dataOra));
    gruppi.set(chiave, [...(gruppi.get(chiave) ?? []), partita]);
  }
  return gruppi;
}
