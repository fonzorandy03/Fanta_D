// Lettura e controllo del listone dei calciatori incollato dall'Amministratore
// di Sistema (US_FD_28, FD-RF-28). Il RAD non ha un caso d'uso per FD-RF-28:
// formato e messaggi sono scelte della card, gli stessi della funzione
// aggiorna_listone del database.
//
// Formato: un calciatore per riga, quattro campi separati da ";"
//   nome;cognome;ruolo;squadra
// Le righe vuote si saltano; la prima riga può essere l'intestazione.

export const RUOLI = ['portiere', 'difensore', 'centrocampista', 'attaccante'] as const;
export type Ruolo = (typeof RUOLI)[number];

export type RigaListone = {
  /** Numero della riga nel testo incollato: serve solo ai messaggi. */
  riga: number;
  nome: string;
  cognome: string;
  ruolo: Ruolo;
  squadra: string;
};

export const MASSIMO_CALCIATORI = 10000;

export const MESSAGGI_LISTONE = {
  vuoto: 'Il listone è vuoto',
  troppi: `Il listone può contenere al massimo ${MASSIMO_CALCIATORI} calciatori`,
  campi: (riga: number) =>
    `Riga ${riga}: servono 4 campi separati da «;» (nome;cognome;ruolo;squadra)`,
  nomeCognome: (riga: number) => `Riga ${riga}: nome e cognome devono avere da 1 a 50 caratteri`,
  ruolo: (riga: number) =>
    `Riga ${riga}: il ruolo deve essere portiere, difensore, centrocampista o attaccante`,
  squadra: (riga: number) => `Riga ${riga}: la squadra deve avere da 1 a 60 caratteri`,
  ripetuto: (riga: number, nome: string, cognome: string, prima: number) =>
    `Riga ${riga}: il calciatore ${nome} ${cognome} è già presente nel listone alla riga ${prima}`,
  soloAmministratore: 'Solo l’Amministratore di Sistema può aggiornare il listone',
  nonRiuscito: 'L’aggiornamento non è andato a buon fine: il listone non è stato modificato. Riprova.',
} as const;

const INTESTAZIONE = 'nome;cognome;ruolo;squadra';

export type EsitoLetturaListone = { ok: true; righe: RigaListone[] } | { ok: false; errore: string };

// caratteri come char_length del database (non unità UTF-16)
function lunghezza(testo: string): number {
  return [...testo].length;
}

function fuoriMisura(testo: string, massimo: number): boolean {
  return lunghezza(testo) < 1 || lunghezza(testo) > massimo;
}

function eRuolo(valore: string): valore is Ruolo {
  return (RUOLI as readonly string[]).includes(valore);
}

// Si ferma alla prima riga non valida, come la funzione del database.
export function leggiListone(testo: string): EsitoLetturaListone {
  const righe: RigaListone[] = [];
  const viste = new Map<string, number>();
  const linee = testo.split(/\r?\n/);

  for (let indice = 0; indice < linee.length; indice++) {
    const linea = linee[indice].trim();
    const numero = indice + 1;
    if (linea === '') continue;
    if (righe.length === 0 && linea.replace(/\s/g, '').toLowerCase() === INTESTAZIONE) continue;

    const campi = linea.split(';').map((campo) => campo.trim());
    if (campi.length !== 4) return { ok: false, errore: MESSAGGI_LISTONE.campi(numero) };

    const [nome, cognome, ruoloScritto, squadra] = campi;
    const ruolo = ruoloScritto.toLowerCase();

    if (fuoriMisura(nome, 50) || fuoriMisura(cognome, 50)) {
      return { ok: false, errore: MESSAGGI_LISTONE.nomeCognome(numero) };
    }
    if (!eRuolo(ruolo)) return { ok: false, errore: MESSAGGI_LISTONE.ruolo(numero) };
    if (fuoriMisura(squadra, 60)) {
      return { ok: false, errore: MESSAGGI_LISTONE.squadra(numero) };
    }

    // stesso calciatore: stesso nome e cognome, senza distinzione tra maiuscole e minuscole
    const chiave = `${nome.toLowerCase()};${cognome.toLowerCase()}`;
    const prima = viste.get(chiave);
    if (prima !== undefined) {
      return { ok: false, errore: MESSAGGI_LISTONE.ripetuto(numero, nome, cognome, prima) };
    }
    viste.set(chiave, numero);

    righe.push({ riga: numero, nome, cognome, ruolo, squadra });
    if (righe.length > MASSIMO_CALCIATORI) return { ok: false, errore: MESSAGGI_LISTONE.troppi };
  }

  if (righe.length === 0) return { ok: false, errore: MESSAGGI_LISTONE.vuoto };
  return { ok: true, righe };
}

// Gli errori di validazione del database (codice 22023) hanno già il
// messaggio da mostrare, per esempio "Riga 7: la squadra «X» non esiste".
// Il divieto (42501) e ogni altro errore hanno un messaggio dell'app.
export function messaggioErroreListone(errore: unknown): { messaggio: string; diRiga: boolean } {
  const dati = errore && typeof errore === 'object' ? (errore as { code?: unknown; message?: unknown }) : {};

  if (dati.code === '22023' && typeof dati.message === 'string') {
    return { messaggio: dati.message, diRiga: true };
  }
  if (dati.code === '42501') return { messaggio: MESSAGGI_LISTONE.soloAmministratore, diRiga: false };
  return { messaggio: MESSAGGI_LISTONE.nonRiuscito, diRiga: false };
}

export function testoRiepilogo(aggiunti: number, aggiornati: number, invariati: number): string {
  return `Listone aggiornato: ${aggiunti} aggiunti, ${aggiornati} aggiornati, ${invariati} invariati`;
}
