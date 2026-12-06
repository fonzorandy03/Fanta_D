// Componenti dell'interfaccia dei mockup (components/ui): ruoli, etichette di
// accessibilità e colori del tema chiaro e scuro.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import {
  Avatar,
  EtichettaSezione,
  Intestazione,
  MessaggioErrore,
  Pillola,
  PulsantePrincipale,
  PulsanteSecondario,
  RiquadroInfo,
  Scheda,
  Schermata,
  inizialeDi,
} from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: jest.fn(() => 'light') }));

const schema = jest.mocked(useColorScheme);
const sfondoDi = (elemento: { props: { style?: unknown } }) =>
  StyleSheet.flatten(elemento.props.style as never)?.backgroundColor;

beforeEach(() => schema.mockReturnValue('light'));

test('Intestazione: titolo, sottotitolo e pulsante indietro con etichetta', async () => {
  const indietro = jest.fn();
  await render(<Intestazione titolo="Schede" sottotitolo="Lega Irpinia" onIndietro={indietro} />);

  expect(screen.getByRole('header', { name: 'Schede' })).toBeTruthy();
  expect(screen.getByText('Lega Irpinia')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Indietro' }));
  expect(indietro).toHaveBeenCalledTimes(1);
});

test('Intestazione senza onIndietro non mostra il pulsante', async () => {
  await render(<Intestazione titolo="Classifica" />);

  expect(screen.queryByRole('button', { name: 'Indietro' })).toBeNull();
});

test('PulsantePrincipale: blu, premibile, disattivato e in caricamento', async () => {
  const premuto = jest.fn();
  const { rerender } = await render(<PulsantePrincipale etichetta="Salva" onPress={premuto} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
  expect(premuto).toHaveBeenCalledTimes(1);
  expect(sfondoDi(screen.getByRole('button', { name: 'Salva' }))).toBe(Colors.light.primary);

  await rerender(<PulsantePrincipale etichetta="Salva" onPress={premuto} caricamento />);
  expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Salva' }));
  expect(premuto).toHaveBeenCalledTimes(1);
});

test('PulsanteSecondario con icona resta un pulsante con il suo nome', async () => {
  await render(<PulsanteSecondario etichetta="Schede" icona="schede" tono="blu" onPress={jest.fn()} />);

  expect(screen.getByRole('button', { name: 'Schede' })).toBeTruthy();
});

test('Pillola mostra il testo con i colori del suo tono', async () => {
  await render(<Pillola testo="Presidente" tono="arancione" />);

  expect(sfondoDi(screen.getByText('Presidente').parent as never)).toBe(Colors.light.accentoChiaro);
});

test('i componenti seguono la modalità scura', async () => {
  schema.mockReturnValue('dark');
  await render(<Pillola testo="Salvata" tono="blu" />);

  expect(sfondoDi(screen.getByText('Salvata').parent as never)).toBe(Colors.dark.primarioChiaro);
});

test('Scheda con tono accento è il riquadro tratteggiato arancione', async () => {
  await render(<Scheda tono="accento" testID="gestione" />);

  const stile = StyleSheet.flatten(screen.getByTestId('gestione').props.style);
  expect(stile).toMatchObject({ borderStyle: 'dashed', borderColor: Colors.light.accento });
});

test('EtichettaSezione è un titolo, mostrato in maiuscolo', async () => {
  await render(<EtichettaSezione testo="Partecipanti (1)" />);

  expect(screen.getByRole('header', { name: 'Partecipanti (1)' })).toBeTruthy();
});

test('MessaggioErrore è un avviso per gli screen reader', async () => {
  await render(<MessaggioErrore testo="Email in formato errato" />);

  expect(screen.getByRole('alert')).toHaveTextContent('Email in formato errato');
});

test('RiquadroInfo errore è un alert, quello informativo no', async () => {
  const { rerender } = await render(<RiquadroInfo tono="errore">Non puoi salvare</RiquadroInfo>);
  expect(screen.getByRole('alert')).toBeTruthy();

  await rerender(<RiquadroInfo>Creando la lega ne diventerai il Presidente</RiquadroInfo>);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('Avatar mostra le iniziali; inizialeDi prende la prima lettera', async () => {
  await render(<Avatar testo={inizialeDi('mario.rossi92')} />);

  // l'avatar è decorativo: lo screen reader lo salta
  expect(screen.getByText('M', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByText('M')).toBeNull();
});

test('Schermata: intestazione, contenuto e pulsante in fondo', async () => {
  await render(
    <Schermata titolo="Crea nuova lega" onIndietro={jest.fn()} piede={<PulsantePrincipale etichetta="Salva" onPress={jest.fn()} />}>
      <EtichettaSezione testo="Regolamento" />
    </Schermata>,
  );

  expect(screen.getByRole('header', { name: 'Crea nuova lega' })).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Regolamento' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Salva' })).toBeTruthy();
});
