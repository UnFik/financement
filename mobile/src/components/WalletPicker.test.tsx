import { fireEvent, render, screen } from '@testing-library/react-native';
import { formatMoney, rupiah } from '@/domain/money';
import { WalletPicker, type WalletOption, type WalletPickerProps } from './WalletPicker';

const onSelect = jest.fn();
const onAdd = jest.fn();
const onClose = jest.fn();

const wallets: readonly WalletOption[] = [
  { id: 'w1', name: 'Rekening Utama', type: 'bank', balance: rupiah(24_800_000) },
  { id: 'w2', name: 'Dompet digital', type: 'digital', balance: rupiah(-15_500) },
  { id: 'w3', name: 'Tunai', type: 'cash', balance: rupiah(1_450_000) },
  { id: 'w4', name: 'Kartu pribadi', type: 'credit_card', balance: rupiah(-500_000) },
];
const shared = { isOpen: true, wallets, onSelect, onAdd, onClose };
const show = (props: Pick<WalletPickerProps, 'selectedId' | 'use' | 'otherSideId'>) =>
  render(<WalletPicker {...({ ...shared, ...props } as WalletPickerProps)} />);
const names = () => screen.getAllByRole('radio').map((row) => row.props.accessibilityLabel);

describe('WalletPicker', () => {
  beforeEach(() => jest.clearAllMocks());

  it('CAT-10: shows the name, the type and the balance of each wallet', async () => {
    await show({ use: 'expense' });
    expect(names()).toEqual([
      `Rekening Utama, Rekening bank · ${formatMoney(rupiah(24_800_000))}`,
      `Dompet digital, Dompet digital · ${formatMoney(rupiah(-15_500))}`,
      `Tunai, Tunai · ${formatMoney(rupiah(1_450_000))}`,
      `Kartu pribadi, Kartu kredit · Terutang ${formatMoney(rupiah(500_000))}`,
    ]);
    expect(
      screen.getByText(`Kartu kredit · Terutang ${formatMoney(rupiah(500_000))}`),
    ).toBeOnTheScreen();
  });

  it.each([
    [0, 'Terutang', 0],
    [50_000, 'Lebih bayar', 50_000],
  ])('CAT-10: shows a card with the balance %d as "%s"', async (balance, word, shown) => {
    const card: WalletOption = {
      id: 'w4',
      name: 'Kartu pribadi',
      type: 'credit_card',
      balance: rupiah(balance),
    };
    await render(<WalletPicker {...shared} use="expense" wallets={[card]} />);
    expect(
      screen.getByText(`Kartu kredit · ${word} ${formatMoney(rupiah(shown))}`),
    ).toBeOnTheScreen();
  });

  it('AKSES-1: gives the selected wallet a mark, and gives the wallet of a tap', async () => {
    await show({ use: 'expense', selectedId: 'w1' });
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
    expect(screen.getByRole('radio', { name: /^Rekening Utama/ })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: /^Tunai/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('w3');
  });

  it.each([
    ['destination', 'Transfer ke', 'Sudah dipakai di Dari'],
    ['source', 'Transfer dari', 'Sudah dipakai di Ke'],
  ] as const)(
    'CAT-3: does not select the wallet of the other side for the %s',
    async (use, title, reason) => {
      await show({ use, selectedId: 'w3', otherSideId: 'w1' });
      expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
      const row = screen.getByRole('radio', { name: /^Rekening Utama/ });
      expect(row).toHaveAccessibleName(
        `Rekening Utama, Rekening bank · ${formatMoney(rupiah(24_800_000))}, ${reason}`,
      );
      expect(row).toBeDisabled();
      expect(screen.getByText(reason)).toBeOnTheScreen();
      await fireEvent.press(row);
      expect(onSelect).not.toHaveBeenCalled();
    },
  );

  it('uses the text of the type, and opens "Tambah dompet"', async () => {
    const { rerender } = await show({ use: 'expense' });
    expect(screen.getByText('Saldo tercatat di tiap dompet.')).toBeOnTheScreen();
    await rerender(<WalletPicker {...shared} use="income" />);
    expect(screen.getByText('Uangnya masuk ke dompet ini.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Tambah dompet/ }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
