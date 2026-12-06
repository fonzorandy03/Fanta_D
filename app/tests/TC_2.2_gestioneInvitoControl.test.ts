// US_FD_24: risposta a un invito in GestioneInvitoControl (UC-FD-05 passi 5-8,
// 7.a, 6.a1). Si simula solo invitoDao. Risultati attesi da UC-FD-05,
// TCS §1.2.2 e TP §11.2.2.
import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';
import { leggiInvito, rispondiInvito } from '@/leghe/dao/invitoDao';

jest.mock('@/leghe/dao/invitoDao', () => ({
  leggiInvito: jest.fn(),
  rispondiInvito: jest.fn(),
}));

const ID_INVITO = '0f0e0d0c-0b0a-4090-8070-605040302010';

// UC-FD-05 6.a1
const MESSAGGIO_NON_VALIDO = 'Invito non valido o scaduto';

const LEGA_IRPINIA = {
  nomeLega: 'Lega dell’Irpinia',
  presidente: 'mario.rossi92',
  girone: 'Girone G',
  partecipanti: 1,
};

beforeEach(() => {
  jest.clearAllMocks();
});

test('TC_2.2 id del link non valido → "Invito non valido o scaduto" senza chiamare il DAO', async () => {
  expect(await GestioneInvitoControl.leggiInvito('non-un-id')).toEqual({
    ok: false,
    errore: MESSAGGIO_NON_VALIDO,
  });
  expect(await GestioneInvitoControl.rispondiInvito('non-un-id', true)).toEqual({
    ok: false,
    errore: MESSAGGIO_NON_VALIDO,
  });
  expect(leggiInvito).not.toHaveBeenCalled();
  expect(rispondiInvito).not.toHaveBeenCalled();
});

test('TC_2.2_5/TC_2.2_6 invito non trovato, già usato o scaduto (il DAO restituisce null) → "Invito non valido o scaduto"', async () => {
  jest.mocked(leggiInvito).mockResolvedValue(null);
  jest.mocked(rispondiInvito).mockResolvedValue(null);

  expect(await GestioneInvitoControl.leggiInvito(ID_INVITO)).toEqual({
    ok: false,
    errore: MESSAGGIO_NON_VALIDO,
  });
  expect(await GestioneInvitoControl.rispondiInvito(ID_INVITO, true)).toEqual({
    ok: false,
    errore: MESSAGGIO_NON_VALIDO,
  });
  expect(leggiInvito).toHaveBeenCalledWith(ID_INVITO);
  expect(rispondiInvito).toHaveBeenCalledWith(ID_INVITO, true);
});

test('TC_2.2 invito valido → dettagli della lega', async () => {
  jest.mocked(leggiInvito).mockResolvedValue(LEGA_IRPINIA);

  expect(await GestioneInvitoControl.leggiInvito(ID_INVITO)).toEqual({ ok: true, dati: LEGA_IRPINIA });
});

test('TC_2.2_7 rifiuto → stato rifiutato', async () => {
  jest.mocked(rispondiInvito).mockResolvedValue('rifiutato');

  expect(await GestioneInvitoControl.rispondiInvito(ID_INVITO, false)).toEqual({
    ok: true,
    dati: 'rifiutato',
  });
  expect(rispondiInvito).toHaveBeenCalledWith(ID_INVITO, false);
});

test('TC_2.2_9 accettazione → stato in_attesa_approvazione', async () => {
  jest.mocked(rispondiInvito).mockResolvedValue('in_attesa_approvazione');

  expect(await GestioneInvitoControl.rispondiInvito(ID_INVITO, true)).toEqual({
    ok: true,
    dati: 'in_attesa_approvazione',
  });
  expect(rispondiInvito).toHaveBeenCalledWith(ID_INVITO, true);
});

test('TC_2.2 utente non autenticato → messaggio "Accedi…"', async () => {
  jest.mocked(leggiInvito).mockRejectedValue(new Error('non_autenticato'));
  jest.mocked(rispondiInvito).mockRejectedValue(new Error('non_autenticato'));

  const lettura = await GestioneInvitoControl.leggiInvito(ID_INVITO);
  const risposta = await GestioneInvitoControl.rispondiInvito(ID_INVITO, true);

  expect(lettura.ok).toBe(false);
  expect(!lettura.ok && lettura.errore).toMatch(/^Accedi/);
  expect(risposta.ok).toBe(false);
  expect(!risposta.ok && risposta.errore).toMatch(/^Accedi/);
});
