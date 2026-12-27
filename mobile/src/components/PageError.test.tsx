import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageError } from './PageError';

let isBroken = true;

function Page() {
  if (isBroken) throw new Error('Kopi Rp 18.000');
  return <Text>Daftar transaksi</Text>;
}

describe('PageError', () => {
  it('PRIV-1: shows no text of the error and shows the page again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderRouter({ index: { default: Page, ErrorBoundary: PageError } });
    expect(screen.getByRole('header', { name: 'Halaman belum bisa dibuka' })).toBeOnTheScreen();
    expect(screen.queryByText(/Kopi|18\.000/)).toBeNull();

    isBroken = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(screen.getByText('Daftar transaksi')).toBeOnTheScreen();
  });
});
