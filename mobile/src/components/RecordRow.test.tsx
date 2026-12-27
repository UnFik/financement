import { fireEvent, render, screen } from '@testing-library/react-native';
import { parseLocalDate } from '@/domain/localDate';
import { formatMoney, rupiah } from '@/domain/money';
import { RecordRow, type RowRecord } from './RecordRow';

const base = { id: 'one', date: parseLocalDate('2026-12-21'), wallet: { name: 'Tunai' } };
const food = { icon: 'food' };
const coffee: RowRecord = { ...base, kind: 'expense', name: 'Kopi', category: food };

const rows: [string, RowRecord, number, string][] = [
  ['an expense has a minus sign', coffee, -18_000, 'Kopi, Tunai, −Rp 18.000'],
  [
    'an income has a plus sign',
    { ...base, kind: 'income', name: 'Gaji', category: { icon: 'salary' } },
    5_000_000,
    'Gaji, Tunai, +Rp 5.000.000',
  ],
  [
    'a transfer has no sign and shows its two wallets',
    {
      ...base,
      kind: 'transfer',
      name: 'Isi dompet digital',
      wallet: { name: 'Rekening Utama' },
      destinationWallet: { name: 'Dompet digital' },
    },
    500_000,
    'Isi dompet digital, Rekening Utama ke Dompet digital, Rp 500.000',
  ],
  [
    'a split shows the number of its categories',
    { ...base, kind: 'split', name: 'Belanja', parts: [{}, {}] },
    -100_000,
    'Belanja, Tunai · 2 kategori, −Rp 100.000',
  ],
  [
    'an adjustment below zero has a minus sign',
    { ...base, kind: 'adjustment' },
    -10_000,
    'Penyesuaian saldo, Tunai, −Rp 10.000',
  ],
  [
    'an adjustment above zero has a plus sign',
    { ...base, kind: 'adjustment' },
    10_000,
    'Penyesuaian saldo, Tunai, +Rp 10.000',
  ],
];

const label = (text: string) => text.replaceAll('Rp ', 'Rp\u00a0');

describe('RecordRow', () => {
  it.each(rows)('AKSES-1, AKSES-5: %s', async (_, record, whole, text) => {
    const onOpen = jest.fn();
    await render(<RecordRow record={record} shownAmount={rupiah(whole)} onOpen={onOpen} />);
    await fireEvent.press(screen.getByRole('button', { name: label(text) }));
    expect(onOpen).toHaveBeenCalledWith('one');
  });

  it('CAT-4: the fee opens its transfer', async () => {
    const onOpen = jest.fn();
    const fee: RowRecord = { ...base, kind: 'fee', transferId: 'transfer', category: food };
    await render(<RecordRow record={fee} shownAmount={rupiah(-2_500)} onOpen={onOpen} />);
    await fireEvent.press(
      screen.getByRole('button', { name: label('Biaya transfer, Tunai, −Rp 2.500') }),
    );
    expect(onOpen).toHaveBeenCalledWith('transfer');
  });

  it('can show a different detail, such as the category', async () => {
    await render(
      <RecordRow
        record={coffee}
        shownAmount={rupiah(-18_000)}
        detail="Makan & Minum"
        onOpen={jest.fn()}
      />,
    );
    expect(screen.getByText('Makan & Minum')).toBeOnTheScreen();
    expect(screen.queryByText('Tunai')).toBeNull();
    expect(screen.getByText(formatMoney(rupiah(-18_000)))).toBeOnTheScreen();
  });
});
