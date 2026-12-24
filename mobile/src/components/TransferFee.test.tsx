import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { formatMoney, rupiah, zeroMoney, type Money } from '@/domain/money';
import { TransferFee } from './TransferFee';

const onChange = jest.fn();

interface FormProps {
  start?: Money | null;
  amount?: Money;
  categoryName?: string;
}

function Form({ start = null, amount = rupiah(50_000), categoryName = 'Biaya admin' }: FormProps) {
  const [fee, setFee] = useState(start);
  return (
    <TransferFee
      fee={fee}
      amount={amount}
      walletName="Rekening Utama"
      categoryName={categoryName}
      onChange={(next) => {
        onChange(next);
        setFee(next);
      }}
    />
  );
}

const money = (whole: number) => formatMoney(rupiah(whole));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const EMPTY = 'Biaya transfer, Tidak ada';
const FILLED = `Biaya transfer, ${money(2_500)}, Total berkurang ${money(52_500)}`;
const CATEGORY = 'Dicatat sebagai pengeluaran Biaya admin.';
const TOTAL = `Total berkurang ${money(52_500)} dari Rekening Utama.`;

describe('TransferFee', () => {
  beforeEach(() => jest.clearAllMocks());

  it('CAT-4: adds a fee of Rp 2.500 and shows the total', async () => {
    await render(<Form />);
    expect(screen.getByText('Tidak ada')).toBeOnTheScreen();
    await press(EMPTY);
    expect(screen.getByText(CATEGORY)).toBeOnTheScreen();
    expect(screen.queryByText(/^Total berkurang/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hapus biaya' })).toBeNull();

    for (const key of ['2', '5', '0', '0']) await press(key);
    expect(screen.getByText(CATEGORY)).toBeOnTheScreen();
    expect(screen.getByText(TOTAL)).toBeOnTheScreen();
    expect(onChange).not.toHaveBeenCalled();
    await press('Simpan');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(rupiah(2_500));
    expect(screen.queryByText(CATEGORY)).toBeNull();
    expect(screen.getByRole('button', { name: FILLED })).toBeOnTheScreen();
    expect(screen.getByText(`Total berkurang ${money(52_500)}`)).toBeOnTheScreen();
  });

  it('CAT-4: gives "Tidak ada" again after "Hapus biaya"', async () => {
    await render(<Form start={rupiah(2_500)} />);
    await press(FILLED);
    expect(screen.getByText(CATEGORY)).toBeOnTheScreen();
    await press('Hapus biaya');
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole('button', { name: EMPTY })).toBeOnTheScreen();
    expect(screen.queryByText(CATEGORY)).toBeNull();
  });

  it('CAT-4: keeps a fee of Rp 0 as no fee', async () => {
    await render(<Form start={rupiah(5)} />);
    await press(`Biaya transfer, ${money(5)}, Total berkurang ${money(50_005)}`);
    await press('Hapus angka');
    await press('Simpan');
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole('button', { name: EMPTY })).toBeOnTheScreen();
  });

  it('changes nothing after a close, and forgets the digits', async () => {
    await render(<Form start={rupiah(2_500)} />);
    await press(FILLED);
    await press('000');
    await press('Tutup');
    expect(onChange).not.toHaveBeenCalled();
    await press(FILLED);
    expect(screen.getByLabelText(`Biaya transfer, ${money(2_500)}`)).toBeOnTheScreen();
  });

  it('CAT-13: uses the new name of the category, and no total for an amount of Rp 0', async () => {
    await render(<Form start={rupiah(2_500)} amount={zeroMoney} categoryName="Biaya bank" />);
    await press(`Biaya transfer, ${money(2_500)}`);
    expect(screen.getByText('Dicatat sebagai pengeluaran Biaya bank.')).toBeOnTheScreen();
    expect(screen.queryByText(/^Total berkurang/)).toBeNull();
  });
});
