import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

// Controlla solo che l'ambiente di test funzioni. Si può cancellare quando
// ci sono i primi test veri delle schermate.
describe('ambiente di test', () => {
  it('mostra un testo', async () => {
    await render(<Text>FantaD</Text>);
    expect(screen.getByText('FantaD')).toBeTruthy();
  });
});
