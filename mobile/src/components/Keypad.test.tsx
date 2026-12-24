import { fireEvent, render, screen } from '@testing-library/react-native';
import { formatMoney, largestEntry, rupiah, zeroMoney, type Money } from '@/domain/money';
import { textStyles } from '@/theme';
import { Keypad } from './Keypad';

const onChange = jest.fn();

const keypad = (value: Money) => (
  <Keypad value={value} label="Nominal" deleteLabel="Hapus angka" onChange={onChange} />
);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('Keypad', () => {
  beforeEach(() => jest.clearAllMocks());

  it('CAT-2: gives the new amount after a key', async () => {
    await render(keypad(rupiah(18)));
    await press('000');
    expect(onChange).toHaveBeenLastCalledWith(rupiah(18_000));
    await press('5');
    expect(onChange).toHaveBeenLastCalledWith(rupiah(185));
    await press('Hapus angka');
    expect(onChange).toHaveBeenLastCalledWith(rupiah(1));
    expect(screen.getAllByRole('button')).toHaveLength(12);
  });

  it('changes nothing after a digit past the limit', async () => {
    await render(keypad(largestEntry));
    await press('9');
    await press('000');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('changes nothing after zero or delete on an empty amount', async () => {
    await render(keypad(zeroMoney));
    await press('0');
    await press('Hapus angka');
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    [9_999_999, 53],
    [10_000_000, 46],
    [100_000_000, 42],
    [1_000_000_000, 38],
    [10_000_000_000, 36],
    [999_999_999_999, 33],
  ])('shows %d in the size %d', async (amount, fontSize) => {
    await render(keypad(rupiah(amount)));
    const text = screen.getByText(formatMoney(rupiah(amount)));
    expect(text).toHaveStyle({ fontSize });
    expect(text.parent).toHaveStyle({ minHeight: textStyles.amountEntry.fontSize * 1.4 });
  });

  it('uses the full size for an empty amount', async () => {
    await render(keypad(zeroMoney));
    expect(screen.getByText(formatMoney(zeroMoney))).toHaveStyle({
      fontSize: textStyles.amountEntry.fontSize,
    });
  });

  it('AKSES-5: keeps a large amount on one line, and gives it a name', async () => {
    await render(keypad(largestEntry));
    const amount = screen.getByText(formatMoney(largestEntry));
    expect(amount).toHaveProp('numberOfLines', 1);
    expect(amount).toHaveProp('adjustsFontSizeToFit', true);
    expect(amount).toHaveAccessibleName(`Nominal, ${formatMoney(largestEntry)}`);
  });
});
