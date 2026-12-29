import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { formatMoney, largestEntry, rupiah, zeroMoney, type Money } from '@/domain/money';
import { textStyles } from '@/theme';
import { EntryAmount, Keys } from './Keypad';

const amountOf = (value: Money) => <EntryAmount value={value} label="Nominal" />;

describe('Keypad', () => {
  it('CAT-2: gives the key that the user presses', async () => {
    const onPress = jest.fn();
    await render(<Keys deleteLabel="Hapus angka" onPress={onPress} />);
    for (const button of screen.getAllByRole('button')) await fireEvent.press(button);
    expect(onPress.mock.calls.flat()).toEqual([
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      ...['000', '0', 'delete'],
    ]);
    expect(screen.getByRole('button', { name: 'Hapus angka' })).toBeOnTheScreen();
  });

  it('AKSES-3: a key keeps its height with 200% text', async () => {
    await render(<Keys deleteLabel="Hapus angka" onPress={jest.fn()} />);
    const lineHeight = 1.366;
    for (const name of ['1', '000']) {
      const { fontSize, maxFontSizeMultiplier } = {
        ...StyleSheet.flatten(screen.getByText(name).props.style),
        ...screen.getByText(name).props,
      };
      const { minHeight } = StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
      expect(maxFontSizeMultiplier).toBeGreaterThan(1);
      expect(fontSize * maxFontSizeMultiplier * lineHeight).toBeLessThanOrEqual(minHeight);
    }
  });

  it.each([
    [9_999_999, 53],
    [10_000_000, 46],
    [100_000_000, 42],
    [1_000_000_000, 38],
    [10_000_000_000, 36],
    [999_999_999_999, 33],
  ])('shows %d in the size %d', async (amount, fontSize) => {
    await render(amountOf(rupiah(amount)));
    const text = screen.getByText(formatMoney(rupiah(amount)));
    expect(text).toHaveStyle({ fontSize });
    expect(text.parent).toHaveStyle({ minHeight: textStyles.amountEntry.fontSize * 1.4 });
  });

  it('uses the full size for an empty amount', async () => {
    await render(amountOf(zeroMoney));
    expect(screen.getByText(formatMoney(zeroMoney))).toHaveStyle({
      fontSize: textStyles.amountEntry.fontSize,
    });
  });

  it('AKSES-5: keeps a large amount on one line, and gives it a name', async () => {
    await render(amountOf(largestEntry));
    const amount = screen.getByText(formatMoney(largestEntry));
    expect(amount).toHaveProp('numberOfLines', 1);
    expect(amount).toHaveProp('adjustsFontSizeToFit', true);
    expect(amount).toHaveAccessibleName(`Nominal, ${formatMoney(largestEntry)}`);
  });
});
