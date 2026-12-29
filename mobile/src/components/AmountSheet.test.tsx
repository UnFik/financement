import { render, screen } from '@testing-library/react-native';
import { formatMoney, largestEntry, rupiah, zeroMoney } from '@/domain/money';
import { pressTogether } from '@/test/pressTogether';
import { AmountSheet } from './AmountSheet';

const onSave = jest.fn();

const open = (value = zeroMoney) =>
  render(
    <AmountSheet
      isOpen
      title="Biaya transfer"
      value={value}
      textsFor={() => []}
      onSave={onSave}
      onClose={jest.fn()}
    />,
  );

describe('AmountSheet', () => {
  beforeEach(() => jest.clearAllMocks());

  it('CAT-2: keeps all digits of keys that come before the screen draws again', async () => {
    await open();
    await pressTogether('1', '2', '3', '4', '5', '6', '7', '8', '9');
    expect(screen.getByText(formatMoney(rupiah(123_456_789)))).toBeOnTheScreen();
    await pressTogether('Hapus angka', 'Hapus angka', '000');
    expect(screen.getByText(formatMoney(rupiah(1_234_567_000)))).toBeOnTheScreen();
  });

  it('CAT-2: keeps the limit when many keys come together', async () => {
    await open(rupiah(9_999_999_999));
    await pressTogether('9', '9', '000');
    expect(screen.getByText(formatMoney(largestEntry))).toBeOnTheScreen();
  });

  it('CAT-2: saves the last key when "Simpan" comes before the screen draws again', async () => {
    await open();
    await pressTogether('2', '5', '000', 'Simpan');
    expect(onSave).toHaveBeenCalledWith(rupiah(25_000));
  });
});
