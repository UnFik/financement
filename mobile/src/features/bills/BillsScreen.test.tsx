import { screen } from '@testing-library/react-native';
import { saveBill, skipBillDue, stopBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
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
  reminder: 1,
  schedule: { kind: 'once', date: parseLocalDate('2026-12-19') },
  payments: null,
};

const internet: NewBill = {
  ...electricity,
  id: 'internet',
  name: 'Internet',
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'internet-category' },
  schedule: { kind: 'monthly', day: 25 },
};

async function createBills(...bills: NewBill[]) {
  const { data } = await createBudgetApp();
  for (const bill of bills) await saveBill(data, bill, builtInIcons);
  return data;
}

const labels = () =>
  screen
    .getAllByLabelText(/Rp|Akan jatuh tempo|Terlambat/)
    .map(({ props }) => props.accessibilityLabel as string);

describe('"Tagihan"', () => {
  it('shows late bills first and then the next ones', async () => {
    const data = await createBills(internet, electricity);
    await startApp(data, '/bills');

    expect(await screen.findByLabelText('Belum dibayar, Rp 835.000')).toBeOnTheScreen();
    const late = labels().findIndex((label) => label.startsWith('Listrik, Terlambat 2 hari'));
    const next = labels().findIndex((label) => label.startsWith('Internet, 25 Des'));
    expect(late).toBeGreaterThanOrEqual(0);
    expect(next).toBeGreaterThan(late);
    expect(screen.getByText('Sudah dibayar')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Internet, 25 Des · Langganan bulanan, Rp 350.000'),
    ).toBeOnTheScreen();
  });

  it('tells how to start when there is no bill', async () => {
    const data = await createBills();
    await startApp(data, '/bills');

    expect(await screen.findByText('Belum ada tagihan')).toBeOnTheScreen();
    expect(screen.getByText('Tambahkan tanggal jatuh tempo pertama.')).toBeOnTheScreen();
  });

  it('keeps a stopped bill on the page', async () => {
    const data = await createBills(internet);
    await stopBill(data, 'internet');
    await skipBillDue(data, { billId: 'internet', key: '2026-12' });
    await startApp(data, '/bills');

    expect(await screen.findByText('Dihentikan')).toBeOnTheScreen();
    await press('Internet');

    expect(await screen.findByText('Tagihan dihentikan')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Batal lewati Internet/ })).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, Tidak ada lagi')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Pos anggaran, Internet, tetap ada')).toBeOnTheScreen();
    expect(screen.queryByText('Ubah tagihan')).toBeNull();
  });
});

describe('a stopped bill that is still late', () => {
  it('stays with the late bills', async () => {
    const data = await createBills(electricity);
    await stopBill(data, 'electricity');
    await startApp(data, '/bills');

    expect(await screen.findByText('Sudah dibayar')).toBeOnTheScreen();
    expect(screen.queryByText('Dihentikan')).toBeNull();
  });
});

describe('the page of a bill', () => {
  it('shows the late date and how the bill repeats', async () => {
    const data = await createBills(electricity);
    await startApp(data, '/bills/electricity?key=2026-12');

    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, 19 Des 2026')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jadwal, Sekali')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nominal, Tetap')).toBeOnTheScreen();
    expect(screen.getByText('Belum ada pembayaran')).toBeOnTheScreen();
  });

  it('shows the payments of a bill in the history', async () => {
    const data = await createBills(internet);
    await payBillDue(data, {
      billId: 'internet',
      key: '2026-12',
      recordId: 'internet-payment',
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(350_000),
      total: null,
    });
    await startApp(data, '/bills/internet?key=2026-12');

    expect(await screen.findByText('Riwayat pembayaran')).toBeOnTheScreen();
    expect(await screen.findByLabelText('25 Des, 21 Des · Tunai, Rp 350.000')).toBeOnTheScreen();
  });
});
