import { GestioneProfiloControl } from '@/account/control/GestioneProfiloControl';
import { aggiornaCredenziali, aggiornaNomeUtente, leggiProfilo } from '@/account/dao/profiloDao';
import { validaProfilo } from '@/account/validazione/profilo';

jest.mock('@/account/dao/profiloDao', () => ({
  aggiornaCredenziali: jest.fn(), aggiornaNomeUtente: jest.fn(), leggiProfilo: jest.fn(),
}));

const attuale = { id: 'mario', nomeUtente: 'mario.rossi92', email: 'mario.rossi@example.it' };
const nuovo = { nomeUtente: 'mario_rossi', email: 'mario.rossi@fantad.it' };
const inAttesa = { email: attuale.email, emailInAttesa: nuovo.email };
const messaggioNome = 'Il nome utente deve contenere da 3 a 20 caratteri tra lettere, numeri, punto e underscore';
const messaggioPassword = 'La password deve contenere da 8 a 50 caratteri, con almeno una maiuscola, una minuscola e un numero';
const inUso = 'Email o nome utente già in uso';

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiProfilo).mockResolvedValue(attuale);
  jest.mocked(aggiornaCredenziali).mockResolvedValue(inAttesa);
});

test.each([
  ['TC_1.4_1 nome troppo corto', { nomeUtente: 'mr' }, messaggioNome],
  ['TC_1.4_2 nome in formato errato', { nomeUtente: 'mario-rossi!' }, messaggioNome],
  ['TC_1.4_4 email vuota', { email: '' }, 'Email in formato errato'],
  ['TC_1.4_5 email in formato errato', { email: 'mario.rossi@example' }, 'Email in formato errato'],
  ['TC_1.4_8 password corta', { password: 'Fanta26' }, messaggioPassword],
  ['TC_1.4_9 password senza maiuscola', { password: 'fantacalcio2026' }, messaggioPassword],
] as const)('%s', (_titolo, variazione, errore) => {
  expect(validaProfilo({ ...nuovo, ...variazione })).toBe(errore);
});

test('TC_1.4_3 nome utente già in uso', async () => {
  jest.mocked(aggiornaNomeUtente).mockRejectedValueOnce({ code: '23505' });
  await expect(GestioneProfiloControl.salvaProfilo(nuovo))
    .resolves.toMatchObject({ ok: false, errore: inUso, parziale: false });
  expect(aggiornaCredenziali).not.toHaveBeenCalled();
});

test('TC_1.4_6 email già in uso', async () => {
  jest.mocked(aggiornaCredenziali).mockRejectedValueOnce({ code: 'email_exists' });
  await expect(GestioneProfiloControl.salvaProfilo(nuovo))
    .resolves.toMatchObject({ ok: false, errore: inUso, parziale: true });
});

test('TC_1.4_7 password invariata, nuova email in attesa di conferma', async () => {
  await expect(GestioneProfiloControl.salvaProfilo(nuovo)).resolves.toEqual({
    ok: true, dati: { id: attuale.id, nomeUtente: nuovo.nomeUtente, ...inAttesa },
  });
  expect(aggiornaCredenziali).toHaveBeenCalledWith(attuale.id, { email: nuovo.email });
});

test('TC_1.4_10 nuova password salvata e nuova email confermata al rientro', async () => {
  await expect(GestioneProfiloControl.salvaProfilo({ ...nuovo, password: 'FantaD2026' }))
    .resolves.toEqual({ ok: true, dati: { id: attuale.id, nomeUtente: nuovo.nomeUtente, ...inAttesa } });
  expect(aggiornaCredenziali).toHaveBeenCalledWith(attuale.id, { email: nuovo.email, password: 'FantaD2026' });
  const confermato = { id: attuale.id, ...nuovo };
  jest.mocked(leggiProfilo).mockResolvedValueOnce(confermato);
  await expect(GestioneProfiloControl.caricaProfilo(attuale.id)).resolves.toEqual({
    ok: true, dati: confermato,
  });
});
