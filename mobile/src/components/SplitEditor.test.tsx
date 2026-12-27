import { useState } from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { formatMoney, rupiah } from '@/domain/money';
import { SplitEditor, type SplitPart } from './SplitEditor';

const categories = [
  { id: 'food', name: 'Makan & Minum', icon: 'food' },
  { id: 'daily', name: 'Belanja Harian', icon: 'shopping' },
  { id: 'house', name: 'Rumah', icon: 'house' },
];
const part = (categoryId: string, whole: number): SplitPart => ({
  categoryId,
  amount: rupiah(whole),
});
const money = (whole: number) => formatMoney(rupiah(whole));
const rest = (whole: number) => `Sisa ${money(whole)} belum dibagi`;
const amountName = (name: string, whole: number) =>
  `Nominal ${name}, ${whole ? money(whole) : 'Isi nominal'}`;
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const choose = (name: string) => fireEvent.press(screen.getByRole('radio', { name }));

const onSave = jest.fn();
const onClose = jest.fn();

async function open(parts: readonly SplitPart[], amount = 100_000) {
  await render(
    <SplitEditor
      isOpen
      amount={rupiah(amount)}
      parts={parts}
      categories={categories}
      onSave={onSave}
      onClose={onClose}
    />,
  );
}

async function enter(name: string, before: number, keys: readonly string[]) {
  await press(amountName(name, before));
  for (let digits = String(before).length; digits > 0; digits -= 1) await press('Hapus angka');
  for (const key of keys) await press(key);
  const saves = screen.getAllByRole('button', { name: 'Simpan' });
  await fireEvent.press(saves[saves.length - 1]!);
}

describe('SplitEditor', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    { left: 60_000, right: 30_000, shares: ['60%', '30%'], text: rest(10_000) },
    { left: 60_000, right: 39_999, shares: ['60%', '40%'], text: rest(1) },
    {
      left: 70_000,
      right: 40_000,
      shares: ['70%', '40%'],
      text: `Lebih ${money(10_000)} dari belanja`,
    },
  ])('R-4.2: refuses $left and $right of 100000', async ({ left, right, shares, text }) => {
    await open([part('food', left), part('daily', right)]);
    expect(screen.getByText('Belanja')).toBeOnTheScreen();
    expect(screen.getByText(money(100_000))).toBeOnTheScreen();
    expect(screen.getByLabelText(`Makan & Minum, ${shares[0]}`)).toBeOnTheScreen();
    expect(screen.getByLabelText(`Belanja Harian, ${shares[1]}`)).toBeOnTheScreen();
    expect(screen.getByText(text)).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();

    await press('Simpan');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert', { name: text })).toBeOnTheScreen();
    expect(button(amountName('Makan & Minum', left))).toBeOnTheScreen();
    expect(button(amountName('Belanja Harian', right))).toBeOnTheScreen();
  });

  it('R-4.2: gives the parts when all is divided', async () => {
    const parts = [part('food', 70_000), part('daily', 30_000)];
    await open(parts);
    expect(screen.getByText('Semua sudah dibagi')).toBeOnTheScreen();
    await press('Simpan');
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(parts);
  });

  it('R-4.2: refuses one category', async () => {
    await open([part('food', 100_000)]);
    await press('Simpan');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert', { name: 'Pilih minimal dua kategori' })).toBeOnTheScreen();
    expect(button(amountName('Makan & Minum', 100_000))).toBeOnTheScreen();
  });

  it('refuses a part of Rp 0', async () => {
    await open([part('food', 100_000), part('daily', 0)]);
    await press('Simpan');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert', { name: 'Isi nominal di atas nol' })).toBeOnTheScreen();
  });

  it('R-4.2: keeps the parts when the amount of the expense changed', async () => {
    await open([part('food', 70_000), part('daily', 30_000)], 120_000);
    expect(screen.getByLabelText('Makan & Minum, 58%')).toBeOnTheScreen();
    expect(screen.getByLabelText('Belanja Harian, 25%')).toBeOnTheScreen();
    expect(screen.getByText(rest(20_000))).toBeOnTheScreen();
  });

  it('adds a part, and a category of a different part is not possible', async () => {
    await open([part('food', 60_000), part('daily', 30_000)]);
    await press('Simpan');
    await press('Tambah kategori');
    expect(screen.getByText('Satu kategori dipakai sekali dalam satu belanja.')).toBeOnTheScreen();
    const used = 'Makan & Minum, Sudah dipakai di bagian lain';
    expect(screen.getByRole('radio', { name: used })).toBeDisabled();
    await choose(used);
    expect(screen.getByRole('radio', { name: used })).toBeOnTheScreen();

    await choose('Rumah, Kategori');
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('Rumah, 0%')).toBeOnTheScreen();

    expect(screen.getByText(`Tersedia ${money(10_000)} untuk bagian ini.`)).toBeOnTheScreen();
    await press('Tutup');
    await enter('Rumah', 0, ['1', '0', '000']);
    expect(screen.getByLabelText('Rumah, 10%')).toBeOnTheScreen();
    expect(screen.getByText('Semua sudah dibagi')).toBeOnTheScreen();

    await press('Simpan');
    expect(onSave).toHaveBeenCalledWith([
      part('food', 60_000),
      part('daily', 30_000),
      part('house', 10_000),
    ]);
  });

  it('accepts more than the available amount and shows how much it is over', async () => {
    await open([part('food', 70_000), part('daily', 3)]);
    await enter('Belanja Harian', 3, ['4', '0', '000']);
    expect(screen.getByText(`Lebih ${money(10_000)} dari belanja`)).toBeOnTheScreen();
    await press(amountName('Makan & Minum', 70_000));
    expect(screen.getByText(`Tersedia ${money(60_000)} untuk bagian ini.`)).toBeOnTheScreen();
  });

  it('changes the category of a part and keeps its amount', async () => {
    await open([part('food', 70_000), part('daily', 30_000)]);
    await press('Belanja Harian, Ganti kategori');
    expect(screen.getByRole('radio', { name: 'Belanja Harian, Kategori' })).toBeChecked();
    await choose('Rumah, Kategori');
    await press('Simpan');
    expect(onSave).toHaveBeenCalledWith([part('food', 70_000), part('house', 30_000)]);
  });

  it('R-4.2: deletes one of two parts, and then refuses one category', async () => {
    await open([part('food', 60_000), part('daily', 40_000)]);
    await press('Hapus Belanja Harian');
    expect(screen.getByText(rest(40_000))).toBeOnTheScreen();
    await press('Simpan');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert', { name: 'Pilih minimal dua kategori' })).toBeOnTheScreen();
  });

  it('shows the delete button for each part', async () => {
    await open([part('food', 60_000), part('daily', 30_000), part('house', 10_000)]);
    await press('Hapus Rumah');
    expect(screen.queryByText('Rumah')).toBeNull();
    expect(screen.getByText(rest(10_000))).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Hapus/ })).toHaveLength(2);
  });

  it('forgets the changes when the user goes back', async () => {
    const saved = [part('food', 70_000), part('daily', 30_000)];
    function Form() {
      const [isOpen, setIsOpen] = useState(true);
      return (
        <>
          <Text onPress={() => setIsOpen(true)}>Buka</Text>
          <SplitEditor
            isOpen={isOpen}
            amount={rupiah(100_000)}
            parts={saved}
            categories={categories}
            onSave={onSave}
            onClose={() => setIsOpen(false)}
          />
        </>
      );
    }
    await render(<Form />);
    await press('Belanja Harian, Ganti kategori');
    await choose('Rumah, Kategori');
    await press('Kembali');
    expect(screen.queryByText('Bagi kategori')).toBeNull();
    await fireEvent.press(screen.getByText('Buka'));
    expect(button(amountName('Belanja Harian', 30_000))).toBeOnTheScreen();
    expect(onSave).not.toHaveBeenCalled();
  });
});
