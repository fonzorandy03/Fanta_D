import {
  chiaveGiorno,
  costruisciGrigliaMese,
  dataBreve,
  dataEstesa,
  dataProssimaPartita,
  etichettaGiorno,
  intervalloMese,
  meseDi,
  nessunaPartita,
  nomeMese,
  raggruppaPerGiorno,
  spostaMese,
  stessoGiorno,
  type PartitaInCasa,
} from '@/dati-sportivi/validazione/calendario';

// Le date si costruiscono con il costruttore locale: i test valgono in ogni fuso orario.
const DOMENICA_22_NOV = new Date(2026, 10, 22, 14, 30);

describe('date in italiano', () => {
  it('data breve', () => expect(dataBreve(DOMENICA_22_NOV)).toBe('22 nov'));
  it('data estesa con orario', () => expect(dataEstesa(DOMENICA_22_NOV)).toBe('dom 22 novembre · 14:30'));
  it('orario con lo zero davanti', () => expect(dataEstesa(new Date(2026, 11, 3, 9, 5))).toBe('gio 3 dicembre · 09:05'));
  it('etichetta della prossima partita', () =>
    expect(dataProssimaPartita(new Date(2026, 10, 26, 20, 0))).toBe('GIO 26 NOV, 20:00'));
  it('etichetta di un giorno con partita', () =>
    expect(etichettaGiorno(DOMENICA_22_NOV, ['Sarnese'])).toBe('domenica 22 novembre, partita in casa contro Sarnese'));
  it('etichetta di un giorno con due partite', () =>
    expect(etichettaGiorno(DOMENICA_22_NOV, ['Sarnese', 'Cavese'])).toBe(
      'domenica 22 novembre, partita in casa contro Sarnese e Cavese',
    ));
  it('etichetta di un giorno senza partite', () =>
    expect(etichettaGiorno(DOMENICA_22_NOV, [])).toBe('domenica 22 novembre'));
  it('nome del mese', () => expect(nomeMese({ anno: 2026, mese: 10 })).toBe('Novembre 2026'));
  it('messaggio senza partite', () =>
    expect(nessunaPartita('Solofra')).toBe('Nessuna partita in casa in programma per Solofra'));
});

describe('mesi', () => {
  it('sposta avanti e indietro oltre l’anno', () => {
    expect(spostaMese({ anno: 2026, mese: 11 }, 1)).toEqual({ anno: 2027, mese: 0 });
    expect(spostaMese({ anno: 2026, mese: 0 }, -1)).toEqual({ anno: 2025, mese: 11 });
    expect(spostaMese({ anno: 2026, mese: 10 }, 0)).toEqual({ anno: 2026, mese: 10 });
  });

  it('l’intervallo va dal primo del mese al primo del mese dopo', () => {
    const { da, a } = intervalloMese({ anno: 2026, mese: 11 });

    expect(da).toEqual(new Date(2026, 11, 1));
    expect(a).toEqual(new Date(2027, 0, 1));
  });

  it('il mese di una data', () => expect(meseDi(DOMENICA_22_NOV)).toEqual({ anno: 2026, mese: 10 }));
});

describe('griglia del mese (settimana da lunedì)', () => {
  const giorni = (mese: { anno: number; mese: number }) =>
    costruisciGrigliaMese(mese).map((settimana) => settimana.map((cella) => cella.giorno));

  it('novembre 2026 inizia di domenica: la prima riga ha sei giorni di ottobre e le righe sono sei', () => {
    const griglia = costruisciGrigliaMese({ anno: 2026, mese: 10 });

    expect(griglia).toHaveLength(6);
    expect(griglia[0].map((cella) => cella.giorno)).toEqual([26, 27, 28, 29, 30, 31, 1]);
    expect(griglia[0].map((cella) => cella.delMese)).toEqual([false, false, false, false, false, false, true]);
    expect(griglia[4].map((cella) => cella.giorno)).toEqual([23, 24, 25, 26, 27, 28, 29]);
    // 30 novembre è il lunedì dell'ultima riga, completata da dicembre
    expect(giorni({ anno: 2026, mese: 10 })[5]).toEqual([30, 1, 2, 3, 4, 5, 6]);
  });

  it('febbraio 2027 inizia di lunedì e ha 28 giorni: quattro righe piene', () => {
    const griglia = costruisciGrigliaMese({ anno: 2027, mese: 1 });

    expect(griglia).toHaveLength(4);
    expect(griglia.flat().every((cella) => cella.delMese)).toBe(true);
    expect(griglia[3][6].giorno).toBe(28);
  });

  it('febbraio 2028 è bisestile: arriva al 29', () => {
    const celle = costruisciGrigliaMese({ anno: 2028, mese: 1 }).flat().filter((cella) => cella.delMese);

    expect(celle).toHaveLength(29);
    expect(celle[28].giorno).toBe(29);
  });

  it('agosto 2026 occupa sei righe', () => {
    expect(costruisciGrigliaMese({ anno: 2026, mese: 7 })).toHaveLength(6);
  });

  it('ogni riga ha sette giorni consecutivi, il lunedì per primo', () => {
    for (const mese of [0, 1, 2, 5, 9, 11]) {
      const griglia = costruisciGrigliaMese({ anno: 2026, mese });
      griglia.forEach((settimana) => {
        expect(settimana).toHaveLength(7);
        expect(settimana[0].data.getDay()).toBe(1);
        expect(settimana[6].data.getDay()).toBe(0);
      });
    }
  });

  it('dicembre 2026 passa all’anno nuovo nell’ultima riga', () => {
    const ultima = costruisciGrigliaMese({ anno: 2026, mese: 11 }).at(-1)!;

    expect(ultima.at(-1)!.data.getFullYear()).toBe(2027);
    expect(ultima.at(-1)!.delMese).toBe(false);
  });
});

describe('partite raggruppate per giorno', () => {
  const partita = (id: number, data: Date, avversaria: string): PartitaInCasa => ({
    id,
    numeroGiornata: 14,
    dataOra: data.toISOString(),
    avversaria,
  });

  it('raggruppa per giorno e ordina per orario', () => {
    const gruppi = raggruppaPerGiorno([
      partita(2, new Date(2026, 10, 22, 17, 0), 'Cavese'),
      partita(1, new Date(2026, 10, 22, 14, 30), 'Sarnese'),
      partita(3, new Date(2026, 10, 29, 15, 0), 'Nocerina'),
    ]);

    expect(gruppi.get(chiaveGiorno(DOMENICA_22_NOV))?.map((p) => p.avversaria)).toEqual(['Sarnese', 'Cavese']);
    expect(gruppi.get(chiaveGiorno(new Date(2026, 10, 29)))?.map((p) => p.avversaria)).toEqual(['Nocerina']);
    expect(gruppi.get(chiaveGiorno(new Date(2026, 10, 23)))).toBeUndefined();
  });

  it('stessoGiorno ignora l’orario', () => {
    expect(stessoGiorno(new Date(2026, 10, 22, 0, 1), new Date(2026, 10, 22, 23, 59))).toBe(true);
    expect(stessoGiorno(new Date(2026, 10, 22), new Date(2026, 11, 22))).toBe(false);
  });
});
