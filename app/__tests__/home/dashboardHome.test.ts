import { etichettaProssimaPartita, formattaPosizione } from '@/leghe/boundary/formattazioneHome';
import {
  giornataInCorso,
  posizioneMia,
  schedaDelRisultato,
  ultimiIncontri,
} from '@/leghe/validazione/dashboardHome';
import type { ClassificaDiLega } from '@/punteggi/dao/classificaDao';
import type { GiornataDiSchede, SchedaInElenco } from '@/schede/dao/schedaDao';

const scheda = (id: string, dataOra: string, punteggio?: number | null, casa = 'Angri'): SchedaInElenco => ({
  id,
  squadraCasa: casa,
  squadraOspite: 'Solofra',
  dataOra,
  stato: 'chiusa',
  golCasa: 1,
  golOspite: 0,
  ...(punteggio !== undefined ? { punteggio } : {}),
});

const giornata = (numero: number, pubblicata: boolean, schede: SchedaInElenco[]): GiornataDiSchede => ({
  numero,
  pubblicata,
  inizio: '2026-11-01T14:00:00Z',
  schede,
});

// mie_schede le manda dalla più recente
const GIORNATE = [
  giornata(11, false, [scheda('s11', '2026-11-29T14:00:00Z')]),
  giornata(10, true, [scheda('s10b', '2026-11-22T16:00:00Z', 11), scheda('s10a', '2026-11-22T14:30:00Z', 10.5)]),
  giornata(9, true, [scheda('s9', '2026-11-15T14:30:00Z', 12.5)]),
  giornata(8, true, [scheda('s8a', '2026-11-08T14:30:00Z', 18), scheda('s8b', '2026-11-08T14:30:00Z', null)]),
  giornata(7, true, [scheda('s7', '2026-11-01T14:30:00Z', 4)]),
];

describe('ultimiIncontri', () => {
  it('somma i punti delle ultime 3 giornate pubblicate, dalla più vecchia', () => {
    expect(ultimiIncontri(GIORNATE)).toEqual([
      { numeroGiornata: 8, punti: 18 },
      { numeroGiornata: 9, punti: 12.5 },
      { numeroGiornata: 10, punti: 21.5 },
    ]);
  });

  it('con meno giornate pubblicate mostra solo quelle', () => {
    expect(ultimiIncontri([GIORNATE[0], GIORNATE[2]])).toEqual([{ numeroGiornata: 9, punti: 12.5 }]);
  });

  it('senza giornate pubblicate è vuoto', () => {
    expect(ultimiIncontri([GIORNATE[0]])).toEqual([]);
  });
});

describe('schedaDelRisultato', () => {
  it('è la prima scheda per orario dell’ultima giornata pubblicata', () => {
    expect(schedaDelRisultato(GIORNATE)).toEqual({ numeroGiornata: 10, scheda: GIORNATE[1].schede[1] });
  });

  it('a pari orario decide la squadra di casa', () => {
    const pari = [giornata(3, true, [
      scheda('b', '2026-11-08T14:30:00Z', 1, 'Nocera'),
      scheda('a', '2026-11-08T14:30:00Z', 1, 'Angri'),
    ])];
    expect(schedaDelRisultato(pari)?.scheda.id).toBe('a');
  });

  it('senza giornate pubblicate è null', () => {
    expect(schedaDelRisultato([GIORNATE[0]])).toBeNull();
    expect(schedaDelRisultato([])).toBeNull();
  });
});

describe('giornataInCorso', () => {
  it('è la giornata più recente non pubblicata', () => {
    expect(giornataInCorso(GIORNATE)).toBe(11);
  });

  it('è null se sono tutte pubblicate', () => {
    expect(giornataInCorso(GIORNATE.slice(1))).toBeNull();
  });
});

describe('posizioneMia', () => {
  const classifica = (ultimaGiornata: number | null): ClassificaDiLega => ({
    lega: 'Lega Demo',
    ultimaGiornata,
    dataAggiornamento: null,
    presidente: false,
    righe: [
      { posizione: 1, partecipante: 'anna', nomeSquadra: null, puntiTotali: 30, sonoIo: false, utenteId: 'a' },
      { posizione: 2, partecipante: 'io', nomeSquadra: null, puntiTotali: 20, sonoIo: true, utenteId: 'b' },
    ],
  });

  it('è la posizione della riga dell’utente', () => {
    expect(posizioneMia(classifica(10))).toBe(2);
  });

  it('è null prima della prima giornata pubblicata', () => {
    expect(posizioneMia(classifica(null))).toBeNull();
  });
});

describe('testi della Home', () => {
  it('etichetta della prossima partita con giorno, data e ora', () => {
    const data = new Date(2026, 10, 22, 14, 30).toISOString();
    expect(etichettaProssimaPartita(data)).toBe('Prossima partita in casa · dom 22 nov, 14:30');
    expect(etichettaProssimaPartita()).toBe('Prossima partita in casa');
  });

  it('posizione con il simbolo di grado, oppure il trattino', () => {
    expect(formattaPosizione(1)).toBe('1°');
    expect(formattaPosizione(null)).toBe('–');
    expect(formattaPosizione(undefined)).toBe('–');
  });
});
