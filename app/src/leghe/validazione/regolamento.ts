// Regole del regolamento di lega (UC-FD-01 passo 4, Test Plan 11.2.1). Sono le
// stesse dei vincoli della tabella regolamento, che il calcolo dei punti legge.

export type Regolamento = {
  bonusGol: number;
  malusAmmonizione: number;
  bonusPronosticoEsatto: number;
};

export type VoceRegolamento = keyof Regolamento;

export type ErroriRegolamento = Partial<Record<VoceRegolamento, string>>;

export const PASSO_REGOLAMENTO = 0.5;

export const REGOLAMENTO_PREDEFINITO: Regolamento = {
  bonusGol: 3,
  malusAmmonizione: -0.5,
  bonusPronosticoEsatto: 5,
};

export const LIMITI_REGOLAMENTO: Record<VoceRegolamento, { minimo: number; massimo: number }> = {
  bonusGol: { minimo: 0.5, massimo: 6 },
  malusAmmonizione: { minimo: -5, massimo: 0 },
  bonusPronosticoEsatto: { minimo: 0.5, massimo: 10 },
};

export const MESSAGGI_REGOLAMENTO: Record<VoceRegolamento, string> = {
  bonusGol: 'Il bonus gol deve essere compreso tra 0,5 e 6 ed essere multiplo di 0,5',
  malusAmmonizione: 'Il malus ammonizione deve essere compreso tra −5 e 0 ed essere multiplo di 0,5',
  bonusPronosticoEsatto:
    'I punti del pronostico esatto devono essere compresi tra 0,5 e 10 ed essere multipli di 0,5',
};

const VOCI = Object.keys(LIMITI_REGOLAMENTO) as VoceRegolamento[];

function valoreValido(voce: VoceRegolamento, valore: number): boolean {
  const { minimo, massimo } = LIMITI_REGOLAMENTO[voce];
  return valore >= minimo && valore <= massimo && Number.isInteger(valore / PASSO_REGOLAMENTO);
}

/** Un messaggio per ogni voce sbagliata; oggetto vuoto se il regolamento è valido. */
export function validaRegolamento(regolamento: Regolamento): ErroriRegolamento {
  const errori: ErroriRegolamento = {};
  for (const voce of VOCI) {
    if (!valoreValido(voce, regolamento[voce])) errori[voce] = MESSAGGI_REGOLAMENTO[voce];
  }
  return errori;
}

/** Il valore dopo un tocco su − (verso -1) o + (verso 1), senza uscire dai limiti. */
export function spostaValore(voce: VoceRegolamento, valore: number, verso: -1 | 1): number {
  const { minimo, massimo } = LIMITI_REGOLAMENTO[voce];
  return Math.min(massimo, Math.max(minimo, valore + verso * PASSO_REGOLAMENTO));
}

/** Come nel mockup FD-MU-7: "+3", "−0,5", "0". */
export function formattaValore(valore: number): string {
  const cifre = String(Math.abs(valore)).replace('.', ',');
  if (valore > 0) return `+${cifre}`;
  return valore < 0 ? `−${cifre}` : cifre;
}
