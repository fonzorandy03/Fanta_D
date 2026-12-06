// US_FD_24: adesione a una lega tramite invito (UC-FD-05 passi 5-8, 7.a, 6.a1),
// schermata PaginaInvitoBoundary. Si simula solo GestioneInvitoControl; la schermata
// è quella vera. Risultati attesi da UC-FD-05, TCS §1.2.2 e TP §11.2.2.
import { fireEvent, render, screen } from '@testing-library/react-native';

import PaginaInvitoBoundary from '@/leghe/boundary/PaginaInvitoBoundary';
import { GestioneInvitoControl } from '@/leghe/control/GestioneInvitoControl';

const ID_INVITO = '0f0e0d0c-0b0a-4090-8070-605040302010';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '0f0e0d0c-0b0a-4090-8070-605040302010' }),
  useRouter: () => ({ push: jest.fn() }),
}));
// le icone sono native: nel test basta che non disegnino nulla
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/leghe/control/GestioneInvitoControl', () => ({
  ...jest.requireActual('@/leghe/control/GestioneInvitoControl'),
  GestioneInvitoControl: { leggiInvito: jest.fn(), rispondiInvito: jest.fn() },
}));

// UC-FD-05 6.a1
const MESSAGGIO_NON_VALIDO = 'Invito non valido o scaduto';

// Dettagli della "Lega dell'Irpinia" che vede luca_bianchi (FD-MU-10)
const LEGA_IRPINIA = {
  nomeLega: 'Lega dell’Irpinia',
  presidente: 'mario.rossi92',
  girone: 'Girone G',
  partecipanti: 1,
};

beforeEach(() => {
  jest.clearAllMocks();
});

async function apriInvitoValido() {
  jest.mocked(GestioneInvitoControl.leggiInvito).mockResolvedValue({ ok: true, dati: LEGA_IRPINIA });
  await render(<PaginaInvitoBoundary />);
  expect(await screen.findByText('Lega dell’Irpinia')).toBeTruthy();
  expect(GestioneInvitoControl.leggiInvito).toHaveBeenCalledWith(ID_INVITO);
}

function pulsantiDiRispostaAssenti() {
  expect(screen.queryByText('Accetta invito')).toBeNull();
  expect(screen.queryByText('Rifiuta')).toBeNull();
}

test.each([
  ['TC_2.2_5 invito già accettato (inviato da 2 giorni)'],
  ['TC_2.2_6 invito inviato da 8 giorni, ora scaduto'],
])('%s → "Invito non valido o scaduto"', async () => {
  jest.mocked(GestioneInvitoControl.leggiInvito).mockResolvedValue({ ok: false, errore: MESSAGGIO_NON_VALIDO });
  await render(<PaginaInvitoBoundary />);

  expect(await screen.findByText(MESSAGGIO_NON_VALIDO)).toBeTruthy();
  expect(GestioneInvitoControl.leggiInvito).toHaveBeenCalledWith(ID_INVITO);
  pulsantiDiRispostaAssenti();
  expect(GestioneInvitoControl.rispondiInvito).not.toHaveBeenCalled();
});

test('TC_2.2_7 tocco su "Rifiuta" → esito di rifiuto', async () => {
  await apriInvitoValido();
  jest.mocked(GestioneInvitoControl.rispondiInvito).mockResolvedValue({ ok: true, dati: 'rifiutato' });

  await fireEvent.press(screen.getByText('Rifiuta'));

  expect(GestioneInvitoControl.rispondiInvito).toHaveBeenCalledTimes(1);
  expect(GestioneInvitoControl.rispondiInvito).toHaveBeenCalledWith(ID_INVITO, false);
  // UC-FD-05 7.a: l'invito è rifiutato (il testo esatto non è nei documenti)
  expect(await screen.findByText(/rifiutat/i)).toBeTruthy();
  pulsantiDiRispostaAssenti();
  expect(screen.queryByText(/attesa/i)).toBeNull();
});

test('TC_2.2_9 tocco su "Accetta invito" → richiesta in attesa di approvazione', async () => {
  await apriInvitoValido();
  jest.mocked(GestioneInvitoControl.rispondiInvito).mockResolvedValue({
    ok: true,
    dati: 'in_attesa_approvazione',
  });

  await fireEvent.press(screen.getByText('Accetta invito'));

  expect(GestioneInvitoControl.rispondiInvito).toHaveBeenCalledTimes(1);
  expect(GestioneInvitoControl.rispondiInvito).toHaveBeenCalledWith(ID_INVITO, true);
  // UC-FD-05 passo 8 e TP: la richiesta resta in attesa di approvazione del Presidente
  expect(await screen.findByText(/attesa.*approvazione/i)).toBeTruthy();
  pulsantiDiRispostaAssenti();
  expect(screen.queryByText(/rifiutat/i)).toBeNull();
});
