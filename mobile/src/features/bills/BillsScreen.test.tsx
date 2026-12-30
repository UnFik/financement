import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { saveBill, skipBillDue, stopBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import type { MonthKey } from '@/domain/bills/billValues';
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

const motorcycle: NewBill = {
  ...electricity,
  id: 'motorcycle',
  name: 'Cicilan motor',
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: 'motorcycle-category' },
  schedule: { kind: 'monthly', day: 31 },
  payments: 12,
};

const service: NewBill = {
  ...electricity,
  id: 'service',
  name: 'Servis motor',
  budget: { type: 'new', categoryId: 'service-category' },
  schedule: { kind: 'once', date: parseLocalDate('2026-12-23') },
};

const INSTALLMENT_KEYS: readonly MonthKey[] = [
  '2026-12',
  '2027-01',
  '2027-02',
  '2027-03',
  '2027-04',
  '2027-05',
  '2027-06',
  '2027-07',
  '2027-08',
  '2027-09',
  '2027-10',
  '2027-11',
];

async function payAll(data: Awaited<ReturnType<typeof createBills>>) {
  for (const key of INSTALLMENT_KEYS) {
    await payBillDue(data, {
      billId: 'motorcycle',
      key,
      recordId: `motorcycle-${key}`,
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(620_000),
      total: null,
    });
  }
}

describe('a finished bill stays on the page', () => {
  it('takes the skip of a one-time bill back', async () => {
    const data = await createBills(service);
    await skipBillDue(data, { billId: 'service', key: '2026-12' });
    await startApp(data, '/bills');

    expect(await screen.findByText('Selesai')).toBeOnTheScreen();
    await press('Servis motor');
    await press(/^Batal lewati Servis motor 23 Desember 2026/);

    expect(await screen.findByLabelText('Jatuh tempo, 23 Des 2026')).toBeOnTheScreen();
    await press('Kembali');

    expect(await screen.findByLabelText(/^Servis motor, 23 Des/)).toBeOnTheScreen();
    expect(screen.queryByText('Selesai')).toBeNull();
  });

  it('opens an installment after its last payment', async () => {
    const data = await createBills(motorcycle);
    await payAll(data);
    await startApp(data, '/bills');

    expect(await screen.findByText('Selesai')).toBeOnTheScreen();
    await press('Cicilan motor');

    const buttons = await screen.findAllByRole('button', { name: /^Batalkan tanda bayar / });
    expect(buttons).toHaveLength(12);
    expect(screen.queryByRole('button', { name: 'Ubah tagihan' })).toBeNull();
    await fireEvent.press(buttons[0]!);
    await press('Batalkan tanda bayar');

    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: /^Batalkan tanda bayar / })).toHaveLength(11),
    );
    expect(screen.getByRole('button', { name: 'Ubah tagihan' })).toBeOnTheScreen();
  });

  it('does not take a bill that repeats', async () => {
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
    await startApp(data, '/bills');

    expect(await screen.findByLabelText(/^Internet, 25 Jan/)).toBeOnTheScreen();
    expect(screen.queryByText('Selesai')).toBeNull();
  });

  it('comes after "Dihentikan", from the latest due date to the oldest', async () => {
    const older: NewBill = {
      ...service,
      id: 'tax',
      name: 'Pajak motor',
      budget: { type: 'new', categoryId: 'tax-category' },
      schedule: { kind: 'once', date: parseLocalDate('2026-12-22') },
    };
    const data = await createBills(older, internet, service);
    await stopBill(data, 'internet');
    await skipBillDue(data, { billId: 'internet', key: '2026-12' });
    await skipBillDue(data, { billId: 'tax', key: '2026-12' });
    await skipBillDue(data, { billId: 'service', key: '2026-12' });
    await startApp(data, '/bills');

    await screen.findByText('Selesai');
    const shown = screen
      .getAllByText(/^(Dihentikan|Selesai|Internet|Servis motor|Pajak motor)$/)
      .map(({ props }) => props.children as string);
    expect(shown).toEqual(['Dihentikan', 'Internet', 'Selesai', 'Servis motor', 'Pajak motor']);
  });
});
