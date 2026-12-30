import { fireEvent, screen } from '@testing-library/react-native';
import { listBills, saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue, type NewPayment } from '@/data/bills/payments';
import { settleBills } from '@/data/bills/settle';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { getRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { createWallet } from '@/data/wallets/walletRepository';
import { dueStates } from '@/domain/bills/dueStates';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { press, startApp } from '@/test/startApp';
import { createBudgetApp } from '@/test/startBudgets';

const electricity: NewBill = {
  id: 'electricity',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'electricity-category' },
  addsToLimit: false,
  reminder: null,
  schedule: { kind: 'once', date: parseLocalDate('2026-12-19') },
  payments: null,
};

const payment: NewPayment = {
  billId: 'electricity',
  key: '2026-12',
  recordId: 'first',
  walletId: 'cash',
  cardWalletId: null,
  amount: rupiah(485_000),
  total: null,
};

const text = (value: string) => value.replaceAll('Rp ', 'Rp\u00a0');

async function createPaidBill(bill: NewBill = electricity) {
  const { data } = await createBudgetApp();
  await saveBill(data, bill, builtInIcons);
  await payBillDue(data, payment);
  return data;
}

type Data = Awaited<ReturnType<typeof createPaidBill>>;

async function dueOfBill(data: Data) {
  const { bills } = await listBills(data);
  return dueStates(bills[0]!, parseLocalDate('2026-12-31'))[0]!;
}

async function payAgainOnASecondPhone(data: Data) {
  await deleteRecord(data, 'first');
  data.setNow('2026-12-21T13:00:00+07:00');
  await payBillDue(data, { ...payment, recordId: 'second' });
  await data.database.write(async (sql) => {
    await sql.run("UPDATE records SET deleted_at = NULL, deleted_date = NULL WHERE id = 'first'");
    await settleBills(sql);
  });
}

describe('a record that pays a bill', () => {
  it('shows it in "Transaksi" and in the detail', async () => {
    const data = await createPaidBill();
    await startApp(data, '/records');

    await press(/^Listrik, Tunai · Bayar tagihan, /);

    expect(await screen.findByLabelText('Bayar tagihan, Listrik, 19 Des')).toBeOnTheScreen();
    expect(screen.queryByText(/^Tidak dihitung dulu/)).toBeNull();
  });

  it('shows that a second payment of a due date does not count', async () => {
    const data = await createPaidBill();
    await payAgainOnASecondPhone(data);
    await startApp(data, '/records');

    expect(
      await screen.findByLabelText(text('Listrik, Tidak dihitung dulu, −Rp 485.000')),
    ).toBeOnTheScreen();
    await press(/^Listrik, Tidak dihitung dulu/);

    expect(
      await screen.findByText(
        'Tidak dihitung dulu. Listrik 19 Des sudah dibayar dengan catatan lain, jadi saldo dan total tidak berubah.',
      ),
    ).toBeOnTheScreen();
  });
});

describe('a payment in "Transaksi" and the bill', () => {
  it('Delete and restore: the bill is paid again with the same balance', async () => {
    const data = await createPaidBill();
    await startApp(data, '/records/first');

    await press('Hapus transaksi');
    await press('Hapus');
    await screen.findByText('Tempat sampah');
    expect((await dueOfBill(data)).isPaid).toBe(false);
    await press('Pulihkan Listrik');

    await screen.findByLabelText(/^Listrik, Tunai · Bayar tagihan/);
    expect((await dueOfBill(data)).isPaid).toBe(true);
  });

  it('The due date is paid again: tells why the record stays in the trash', async () => {
    const data = await createPaidBill();
    await deleteRecord(data, 'first');
    await payBillDue(data, { ...payment, recordId: 'second' });
    await startApp(data, '/trash');

    await press('Pulihkan Listrik');

    expect(
      await screen.findByText(
        'Belum dipulihkan. Listrik 19 Des sudah dibayar dengan catatan lain.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Belum tersimpan')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pulihkan Listrik' })).toBeOnTheScreen();
    expect((await dueOfBill(data)).counted).toHaveLength(1);
  });

  async function changeAmount(data: Data, ...keys: string[]) {
    await startApp(data, '/records/first/edit');
    await press(/^Nominal, /);
    for (let digit = 0; digit < 6; digit += 1) await press('Hapus angka');
    for (const key of keys) await press(key);
    await press('Simpan');
    await press('Simpan perubahan');
  }

  it('A lower amount: the bill has the rest left', async () => {
    const data = await createPaidBill();

    await changeAmount(data, '4', '6', '5', '000');

    await screen.findByText('Detail transaksi');
    expect((await dueOfBill(data)).left).toEqual(rupiah(20_000));
  });

  it('The user paid one day before: the bill has the new date of payment', async () => {
    const data = await createPaidBill();
    await startApp(data, '/records/first/edit');

    await press('Tanggal, 21 Des 2026');
    await press(/20 Des/);
    await press(/^Pakai /);
    await press('Simpan perubahan');

    await screen.findByText('Detail transaksi');
    expect((await dueOfBill(data)).counted[0]!.paidOn).toBe('2026-12-20');
  });

  it('tells the largest amount when the new one is more than the bill', async () => {
    const data = await createPaidBill();

    await changeAmount(data, '5', '0', '0', '000');

    expect(
      await screen.findByLabelText(text('Paling banyak Rp 485.000, sesuai sisa tagihan ini.')),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Belum tersimpan')).toBeNull();
    expect(await getRecord(data, 'first')).toMatchObject({ amount: rupiah(485_000) });
  });

  it('keeps the payment of a card bill on a credit card', async () => {
    const { data } = await createBudgetApp();
    for (const [id, type] of [
      ['card', 'credit_card'],
      ['bank', 'bank'],
    ] as const) {
      await createWallet(data, {
        id,
        name: id,
        type,
        shownOpeningBalance: rupiah(0),
        openingDate: parseLocalDate('2026-11-01'),
      });
    }
    await saveBill(data, { ...electricity, budget: { type: 'none' } }, builtInIcons);
    await payBillDue(data, { ...payment, cardWalletId: 'card' });
    await startApp(data, '/records/first/edit');

    await press('Ke, card');
    await fireEvent.press((await screen.findAllByRole('radio', { name: /^bank/ })).at(-1)!);
    await press('Simpan perubahan');

    expect(
      await screen.findByText(/Ini pembayaran tagihan kartu\. Pilih kartu kredit/),
    ).toBeOnTheScreen();
    expect(await getRecord(data, 'first')).toMatchObject({ destinationWallet: { name: 'card' } });
  });
});
