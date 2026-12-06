import { fireEvent, render, screen } from '@testing-library/react-native';

import FormSegnalazioneBoundary from '@/admin/boundary/FormSegnalazioneBoundary';
import GestioneSegnalazioniBoundary from '@/admin/boundary/GestioneSegnalazioniBoundary';
import { GestioneSegnalazioniControl } from '@/admin/control/GestioneSegnalazioniControl';
import { inserisciSegnalazione, leggiSegnalazioni, salvaStatoSegnalazione } from '@/admin/dao/segnalazioneDao';

jest.mock('@/global.css', () => ({}));
jest.mock('@/admin/dao/segnalazioneDao', () => ({
  inserisciSegnalazione: jest.fn(), leggiSegnalazioni: jest.fn(), salvaStatoSegnalazione: jest.fn(),
}));

const segnalazione = {
  id: 'segnalazione-1', descrizione: 'La classifica non si aggiorna.', dataInvio: '2026-12-06T15:00:00Z', stato: 'aperta',
} as const;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(leggiSegnalazioni).mockResolvedValue({ segnalazioni: [segnalazione], altre: false });
});

test('valida una descrizione obbligatoria e il limite di 300 caratteri', async () => {
  await expect(GestioneSegnalazioniControl.inviaSegnalazione(' \n\t ')).resolves.toEqual({
    ok: false, errore: 'Inserisci una descrizione.',
  });
  await expect(GestioneSegnalazioniControl.inviaSegnalazione('è'.repeat(301))).resolves.toEqual({
    ok: false, errore: 'La descrizione non può superare 300 caratteri.',
  });
  expect(inserisciSegnalazione).not.toHaveBeenCalled();

  const testo = '⚽'.repeat(299) + '😀';
  await expect(GestioneSegnalazioniControl.inviaSegnalazione(' ' + testo + ' ')).resolves.toEqual({ ok: true });
  expect(inserisciSegnalazione).toHaveBeenCalledWith(testo);
});

test('mantiene la descrizione se il salvataggio fallisce e poi mostra il successo', async () => {
  jest.mocked(inserisciSegnalazione).mockRejectedValueOnce(new Error('offline'));
  const torna = jest.fn();
  await render(<FormSegnalazioneBoundary onIndietro={torna} />);
  const testo = segnalazione.descrizione;
  await fireEvent.changeText(screen.getByLabelText('Descrizione'), testo);
  await fireEvent.press(screen.getByRole('button', { name: 'Invia segnalazione' }));

  expect(await screen.findByText('Non è stato possibile inviare la segnalazione. Riprova.')).toBeTruthy();
  expect(screen.getByDisplayValue(testo)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Invia segnalazione' }));
  expect(await screen.findByText('Segnalazione inviata.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Torna al profilo' }));
  expect(torna).toHaveBeenCalledTimes(1);
});

test('mostra il contatore e il messaggio di limite senza inviare il testo', async () => {
  await render(<FormSegnalazioneBoundary onIndietro={jest.fn()} />);
  await fireEvent.changeText(screen.getByLabelText('Descrizione'), 'x'.repeat(301));
  expect(screen.getByText('301/300')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Invia segnalazione' }));
  expect(await screen.findByText('La descrizione non può superare 300 caratteri.')).toBeTruthy();
  expect(inserisciSegnalazione).not.toHaveBeenCalled();
});

test('l’amministratore può prendere in esame e poi risolvere la segnalazione', async () => {
  jest.mocked(salvaStatoSegnalazione).mockResolvedValue(true);
  await render(<GestioneSegnalazioniBoundary />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Prendi in esame' }));
  expect(await screen.findByText('In esame')).toBeTruthy();
  expect(salvaStatoSegnalazione).toHaveBeenCalledWith(segnalazione.id, 'in_lavorazione', 'aperta');

  await fireEvent.press(screen.getByRole('button', { name: 'Segna come risolta' }));
  expect(await screen.findByText('Risolta')).toBeTruthy();
  expect(salvaStatoSegnalazione).toHaveBeenLastCalledWith(segnalazione.id, 'risolta', 'in_lavorazione');
  expect(screen.queryByRole('button', { name: 'Segna come risolta' })).toBeNull();
});

test('mostra un errore e mantiene lo stato se l’aggiornamento non riesce', async () => {
  jest.mocked(salvaStatoSegnalazione).mockResolvedValue(false);
  await render(<GestioneSegnalazioniBoundary />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Prendi in esame' }));

  expect(await screen.findByText('Impossibile aggiornare la segnalazione. Ricarica l’elenco e riprova.')).toBeTruthy();
  expect(screen.getByText('Aperta')).toBeTruthy();
});
