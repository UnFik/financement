import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { formatMoney, largestEntry, rupiah, zeroMoney } from '@/domain/money';
import { pressTogether } from '@/test/pressTogether';
import { AmountSheet } from './AmountSheet';
import { FeeSheet } from './FeeSheet';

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

function scrollsWith(name: string) {
  let node = screen.getByRole('button', { name }).parent;
  while (node) {
    if (node.type === 'RCTScrollView') return true;
    node = node.parent;
  }
  return false;
}

const openFee = () =>
  render(
    <FeeSheet
      isOpen
      fee={null}
      amount={rupiah(50_000)}
      walletName="Rekening Utama"
      categoryName="Biaya admin"
      onChange={jest.fn()}
      onClose={jest.fn()}
    />,
  );

const totalSpace = () =>
  screen.getByText(
    `Total berkurang ${formatMoney(rupiah(1_000_000_049_999))} dari Rekening Utama.`,
    { includeHiddenElements: true },
  );

describe('AmountSheet', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it('AKSES-3: keeps the keys and "Simpan" outside the part that scrolls', async () => {
    await open();
    for (const name of ['1', '000', 'Hapus angka', 'Simpan']) expect(scrollsWith(name)).toBe(false);
  });

  it('CAT-2: keeps the space of the total before and after the first digit', async () => {
    await openFee();
    expect(totalSpace()).toHaveStyle({ opacity: 0 });
    for (const count of [1, 2, 7, 12]) {
      await pressTogether(...Array.from({ length: count }, () => '1'));
      expect(totalSpace()).toBeOnTheScreen();
      expect(screen.getByText(/^Total berkurang .*dari Rekening Utama/)).toBeOnTheScreen();
    }
  });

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

  const window = (height: number, fontScale: number) =>
    jest
      .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 360, height, scale: 2, fontScale });

  const openWithRemove = () =>
    render(
      <AmountSheet
        isOpen
        title="Biaya transfer"
        value={zeroMoney}
        textsFor={() => []}
        remove={{ label: 'Hapus biaya', onPress: jest.fn() }}
        onSave={onSave}
        onClose={jest.fn()}
      />,
    );

  const isInScroll = (node: ReturnType<typeof screen.getByText> | null) => {
    while (node) {
      if (node.type === 'RCTScrollView') return true;
      node = node.parent;
    }
    return false;
  };

  it.each([
    { height: 640, fontScale: 1 },
    { height: 640, fontScale: 2 },
    { height: 800, fontScale: 2 },
  ])(
    'AKSES-3: keeps the amount and "Hapus biaya" outside the part that scrolls, $height at $fontScale',
    async ({ height, fontScale }) => {
      window(height, fontScale);
      await openWithRemove();

      expect(isInScroll(screen.getByText(formatMoney(zeroMoney)))).toBe(false);
      expect(scrollsWith('Hapus biaya')).toBe(false);
      expect(isInScroll(screen.getByRole('header'))).toBe(true);
    },
  );

  it.each([
    { height: 640, fontScale: 1, key: 48 },
    { height: 800, fontScale: 1.3, key: 48 },
    { height: 800, fontScale: 1, key: 56 },
  ])(
    'AKSES-3: gives a key the height $key in a window of $height at $fontScale',
    async ({ height, fontScale, key }) => {
      window(height, fontScale);
      await openWithRemove();

      const { minHeight } = ReactNative.StyleSheet.flatten(
        screen.getByRole('button', { name: '1' }).props.style,
      );
      expect(minHeight).toBe(key);
    },
  );

  it.each([
    { fontScale: 1, largest: undefined },
    { fontScale: 2, largest: 1.3 },
  ])('AKSES-3: limits the size of the amount at $fontScale', async ({ fontScale, largest }) => {
    window(640, fontScale);
    await openWithRemove();

    const amount = screen.getByText(formatMoney(zeroMoney));
    expect(amount.props.maxFontSizeMultiplier).toBe(largest);
  });
});
