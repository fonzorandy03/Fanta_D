import { fireEvent, render, screen } from '@testing-library/react-native';
import type { EsitoRegistrazione } from '@/account/control/RegistrazioneControl';
import FormRegistrazioneBoundary from '@/account/boundary/FormRegistrazioneBoundary';

jest.mock('expo-router', () => ({ useRouter: () => ({ canGoBack: () => false, replace: jest.fn() }) }));
jest.setTimeout(15000);

test('TC_1.1_10 il modulo autenticato avvia il passo 2 di 2', async () => {
  const passoSuccessivo = jest.fn();
  const registra = jest.fn().mockResolvedValue({
    ok: true, dati: { stato: 'autenticato' },
  } satisfies EsitoRegistrazione);

  await render(<FormRegistrazioneBoundary registra={registra} vaiAllaSceltaSquadra={passoSuccessivo} />);
  for (const [etichetta, valore] of [
    ['Nome utente', 'sara_conti'], ['Email', 'sara.conti@example.it'],
    ['Password', 'SaraConti26A'], ['Conferma password', 'SaraConti26A'],
  ]) {
    await fireEvent.changeText(screen.getByLabelText(etichetta), valore);
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Continua' }));
  expect(passoSuccessivo).toHaveBeenCalledTimes(1);
});
