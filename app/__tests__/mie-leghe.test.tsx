// US_FD_25: visualizzazione delle mie leghe (TC_2.4_1 e TC_2.4_2), lato GUI.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import Leghe from '@/app/(tabs)/leghe';
import { leggiMieLeghe, type LegaPartecipata } from '@/leghe/api/legheApi';

jest.mock('@/leghe/api/legheApi', () => ({
  ...jest.requireActual('@/leghe/api/legheApi'),
  leggiMieLeghe: jest.fn(),
}));

// Il tema importa il CSS del web, che Jest non sa leggere.
jest.mock('@/global.css', () => ({}));

// Senza navigatore: il focus coincide con il montaggio della schermata.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    Link: ({ children }: { children: unknown }) => children,
    router: { push: jest.fn(), replace: jest.fn() },
    useFocusEffect: (effetto: () => void) => useEffect(effetto, [effetto]),
  };
});

const IRPINIA: LegaPartecipata = {
  id: 'aaaaaaaa-0000-0000-0000-000000000001',
  nome: "Lega dell'Irpinia",
  girone: 'Girone Test',
  partecipanti: 2,
  presidente: false,
};

const AMICI: LegaPartecipata = {
  id: 'aaaaaaaa-0000-0000-0000-000000000002',
  nome: 'Lega degli amici',
  girone: 'Girone Test',
  partecipanti: 2,
  presidente: false,
};

const COMANDO_CREA = /Crea nuova lega/;

async function apriSezioneLeghe(leghe: LegaPartecipata[]) {
  jest.mocked(leggiMieLeghe).mockResolvedValue({ ok: true, leghe });
  await render(<Leghe />);
}

describe('US_FD_25: sezione "Leghe"', () => {
  beforeEach(() => jest.clearAllMocks());

  it("TC_2.4_1: mostra solo le due leghe a cui l'utente partecipa", async () => {
    await apriSezioneLeghe([IRPINIA, AMICI]);

    expect(await screen.findByText("Lega dell'Irpinia")).toBeTruthy();
    expect(screen.getByText('Lega degli amici')).toBeTruthy();
    expect(screen.queryByText('Lega del Cilento')).toBeNull();
    // gli unici pulsanti sono il comando di creazione e le due leghe
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('TC_2.4_2: senza leghe mostra l\'elenco vuoto con il comando "Crea nuova lega"', async () => {
    await apriSezioneLeghe([]);

    expect(screen.getByRole('button', { name: COMANDO_CREA })).toBeTruthy();
    // nessuna scheda di lega e nessun errore
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(leggiMieLeghe).toHaveBeenCalledTimes(1);
  });

  it('Extra: toccando una lega si apre /lega/[id]', async () => {
    await apriSezioneLeghe([IRPINIA, AMICI]);

    await fireEvent.press(await screen.findByText('Lega degli amici'));

    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/lega/[id]',
        params: expect.objectContaining({ id: AMICI.id }),
      }),
    );
  });
});
