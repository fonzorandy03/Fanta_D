import { formattaDataOra, siglaSquadra } from '@/schede/boundary/formattazionePartita';
import {
  MESSAGGI,
  messaggioErroreSalvataggio,
  validaSelezione,
} from '@/schede/validazione/selezionePartite';

describe('validazione della scelta delle partite', () => {
  it('chiede almeno una partita', () => {
    expect(validaSelezione([])).toBe('Seleziona almeno una partita prima di salvare');
  });

  it('accetta una o più partite', () => {
    expect(validaSelezione([1])).toBeUndefined();
    expect(validaSelezione([1, 2])).toBeUndefined();
  });
});

describe('errori del salvataggio', () => {
  it.each([MESSAGGI.giornataIniziata, MESSAGGI.partiteNonValide, MESSAGGI.nessunaPartita])(
    'mostra il messaggio previsto: %s',
    (message) => {
      expect(messaggioErroreSalvataggio({ code: 'P0001', message })).toBe(message);
    },
  );

  it('traduce il permesso negato', () => {
    expect(messaggioErroreSalvataggio({ code: '42501', message: 'permission denied' })).toBe(
      MESSAGGI.soloPresidente,
    );
  });

  it.each([new Error('Network request failed'), { code: '23503', message: 'foreign key' }, null])(
    'non mostra i dettagli degli errori imprevisti',
    (errore) => {
      expect(messaggioErroreSalvataggio(errore)).toBe(MESSAGGI.salvataggioNonRiuscito);
    },
  );
});

describe('formattazione delle partite', () => {
  it('scrive giorno, data e ora', () => {
    expect(formattaDataOra(new Date(2026, 10, 15, 14, 30).toISOString())).toBe('dom 15 nov · 14:30');
  });

  it('ricava la sigla della squadra', () => {
    expect(siglaSquadra('Angri')).toBe('AN');
    expect(siglaSquadra('Porto Adriatico FC')).toBe('PA');
  });
});
