import { render, screen } from '@testing-library/react-native';
import { AccountPage } from './AccountPage';

it('AKSES-3: limits the size of the large title, so a long word stays on one line', async () => {
  await render(<AccountPage header="Sinkronisasi" title="Aktifkan sinkronisasi?" />);
  expect(screen.getByRole('header', { name: 'Aktifkan sinkronisasi?' })).toHaveProp(
    'maxFontSizeMultiplier',
    1.6,
  );
});
