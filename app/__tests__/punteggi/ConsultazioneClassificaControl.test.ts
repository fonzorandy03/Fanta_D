import { ConsultazioneClassificaControl } from '@/punteggi/control/ConsultazioneClassificaControl';
import { leggiClassifica } from '@/punteggi/dao/classificaDao';
import { MESSAGGI_CLASSIFICA } from '@/punteggi/validazione/classifica';

jest.mock('@/punteggi/dao/classificaDao', () => ({ leggiClassifica: jest.fn() }));

const leggi = jest.mocked(leggiClassifica);

beforeEach(() => jest.resetAllMocks());

it('restituisce la classifica della lega', async () => {
  const classifica = {
    lega: 'Lega Irpinia',
    ultimaGiornata: 12,
    dataAggiornamento: null,
    presidente: false,
    righe: [],
  };
  leggi.mockResolvedValue(classifica);

  await expect(ConsultazioneClassificaControl.consultaClassifica('lega-1')).resolves.toEqual({
    stato: 'pronta',
    ...classifica,
  });
  expect(leggi).toHaveBeenCalledWith('lega-1');
});

it('a chi non partecipa dice che la classifica è riservata', async () => {
  leggi.mockRejectedValue({ code: '42501', message: 'permission denied' });

  await expect(ConsultazioneClassificaControl.consultaClassifica('lega-1')).resolves.toEqual({
    stato: 'vietata',
    messaggio: MESSAGGI_CLASSIFICA.soloPartecipanti,
  });
});

it('se il server non risponde la classifica non è disponibile', async () => {
  leggi.mockRejectedValue(new Error('Network request failed'));

  await expect(ConsultazioneClassificaControl.consultaClassifica('lega-1')).resolves.toEqual({
    stato: 'non_disponibile',
    messaggio: MESSAGGI_CLASSIFICA.nonDisponibile,
  });
});
