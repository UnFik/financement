import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { formatMoney, rupiah } from '@/domain/money';
import { ListRow } from './ListRow';

const expense = formatMoney(rupiah(-18_000));

describe('ListRow', () => {
  it('AKSES-5: the screen reader reads the title, the detail and the amount with its sign', async () => {
    const onPress = jest.fn();
    await render(<ListRow title="Kopi" detail="Tunai" amount={expense} onPress={onPress} />);
    const row = screen.getByRole('button', { name: `Kopi, Tunai, ${expense}` });
    expect(expense).toContain('\u2212');
    await fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is one text without an action, and not a button', async () => {
    await render(<ListRow title="Kopi" amount={expense} />);
    expect(screen.getByLabelText(`Kopi, ${expense}`)).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('can have a different name for the screen reader', async () => {
    await render(
      <ListRow title="Isi dompet" accessibilityLabel="Isi dompet, transfer" onPress={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Isi dompet, transfer' })).toBeOnTheScreen();
  });

  it.each([
    [1, 'right'],
    [2, undefined],
  ])('AKSES-3: with the text size %s, the amount has the side %s', async (fontScale, side) => {
    const before = Dimensions.get('window');
    Dimensions.set({ window: { ...before, fontScale } });
    await render(<ListRow title="Kopi" amount={expense} />);
    const amount = screen.getByText(expense);
    expect(StyleSheet.flatten(amount.props.style).textAlign).toBe(side);
    expect(amount.props.numberOfLines).toBe(1);
    expect(amount.props.adjustsFontSizeToFit).toBe(true);
    await screen.unmount();
    Dimensions.set({ window: before });
  });
});
