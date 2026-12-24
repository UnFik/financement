import { screen } from '@testing-library/react-native';
import { createTestData } from '@/test/createTestData';
import { renderWithData } from '@/test/renderWithData';
import { FoundationScreen } from './FoundationScreen';

describe('FoundationScreen', () => {
  it('shows an amount, the date of the phone and the version of the database', async () => {
    await renderWithData(<FoundationScreen />, await createTestData());
    expect(await screen.findByText('Versi database 1')).toBeOnTheScreen();
    expect(screen.getByText('Rp\u00a025.500')).toBeOnTheScreen();
    expect(screen.getByText('Senin, 21 Des 2026')).toBeOnTheScreen();
  });
});
