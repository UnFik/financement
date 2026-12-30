import { fireEvent, render, screen } from '@testing-library/react-native';
import { placeViews } from '@/test/placeViews';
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

  const place = (name: string, y: number, height: number) => {
    let node = screen.getByRole('button', { name }).parent;
    while (node && !node.props.onLayout) node = node.parent;
    return fireEvent(node!, 'layout', { nativeEvent: { layout: { y, height } } });
  };

  const placeAmount = (y: number, height: number) =>
    fireEvent(screen.getByText(formatMoney(zeroMoney)).parent!, 'layout', {
      nativeEvent: { layout: { y, height } },
    });

  it.each([
    { view: 300, y: 36 },
    { view: 200, y: 120 },
  ])('AKSES-3: shows "Hapus biaya" and the whole amount, view $view', async ({ view, y }) => {
    const { layOut, scrollTo } = placeViews(() => undefined);
    await render(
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
    await layOut(view);
    await placeAmount(120, 160);
    await place('Hapus biaya', 288, 48);

    expect(scrollTo).toHaveBeenLastCalledWith({ y, animated: false });
  });

  it('AKSES-3: brings the amount into view again when the content gets its size', async () => {
    const { layOut, scrollTo, form } = placeViews(() => undefined);
    await open();
    await layOut(200);
    await placeAmount(120, 160);
    scrollTo.mockClear();
    await fireEvent(form(), 'contentSizeChange', 360, 280);

    expect(scrollTo).toHaveBeenCalledWith({ y: 80, animated: false });
  });
});
