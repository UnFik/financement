import { screen } from '@testing-library/react-native';
import { saveBill, stopBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { listCategories } from '@/data/categories/categoryRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectPath, press, refreshApp, startApp } from '@/test/startApp';
import { createBudgetApp } from '@/test/startBudgets';
import { nameOf } from './categoryRows';

const service: NewBill = {
  id: 'service',
  name: 'Servis motor',
  isChanging: false,
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'service-category' },
  addsToLimit: false,
  reminder: null,
  schedule: { kind: 'once', date: parseLocalDate('2026-12-23') },
  payments: null,
};

const electricity: NewBill = {
  ...service,
  id: 'electricity',
  name: 'Listrik',
  budget: { type: 'new', categoryId: 'electricity-category' },
  schedule: { kind: 'monthly', day: 25 },
};

async function createBills(...bills: NewBill[]) {
  const { data } = await createBudgetApp();
  for (const bill of bills) await saveBill(data, bill, builtInIcons);
  return data;
}

const paidService = { billId: 'service', key: '2026-12', recordId: 'payment' } as const;

const pay = (data: Awaited<ReturnType<typeof createBills>>) =>
  payBillDue(data, {
    ...paidService,
    walletId: 'cash',
    cardWalletId: null,
    amount: rupiah(350_000),
    total: null,
  });

const archivedNames = async (data: Awaited<ReturnType<typeof createBills>>) =>
  (await listCategories(data)).archived.map(nameOf);

const IN_USE =
  'Listrik dipakai tagihan yang masih aktif. Hentikan tagihannya atau pindahkan ke pos lain dulu.';

describe('a category that a bill made', () => {
  it('is after the built-in categories with "Dari tagihan"', async () => {
    const data = await createBills(electricity);
    await startApp(data, '/categories');

    expect(await screen.findByLabelText('Listrik, Dari tagihan')).toBeOnTheScreen();
    const names = (await listCategories(data)).expense.map(nameOf);
    expect(names.at(-1)).toBe('Listrik');
  });

  it('cannot be archived while the bill is active', async () => {
    const data = await createBills(electricity);
    await startApp(data, '/categories');

    await press('Listrik, Dari tagihan');
    await press('Arsipkan kategori');
    await press('Arsipkan');

    expect(await screen.findByText(IN_USE)).toBeOnTheScreen();
    expect(screen.queryByText('Belum tersimpan')).toBeNull();
    expect(await archivedNames(data)).toEqual([]);
  });

  it('can be archived after the user stops the bill', async () => {
    const data = await createBills(electricity);
    await stopBill(data, 'electricity');
    await startApp(data, '/categories');

    await press('Listrik, Dari tagihan');
    await press('Arsipkan kategori');
    await press('Arsipkan');

    await expectPath(/^\/categories$/);
    expect(await archivedNames(data)).toEqual(['Listrik']);
  });

  it('can be archived after the bill is finished', async () => {
    const data = await createBills(service);
    await pay(data);
    await startApp(data, '/categories');

    await press('Servis motor, Dari tagihan');
    await press('Arsipkan kategori');
    await press('Arsipkan');

    await expectPath(/^\/categories$/);
    expect(await archivedNames(data)).toEqual(['Servis motor']);
  });
});

describe('the budget of a one-time bill', () => {
  it('shows why it is archived, and stays active after "Aktifkan … lagi"', async () => {
    const data = await createBills(service);
    await pay(data);
    data.setNow('2027-01-02T12:00:00+07:00');
    await startApp(data, '/categories/archived');

    expect(
      await screen.findByLabelText('Servis motor, Dari tagihan sekali bayar'),
    ).toBeOnTheScreen();
    await press('Aktifkan Servis motor lagi');

    expect(await screen.findByText('Servis motor aktif lagi')).toBeOnTheScreen();
    expect(
      screen.getByText('Sekarang kategori biasa, jadi tidak diarsipkan otomatis lagi.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Servis motor, Aktif')).toBeOnTheScreen();

    data.setNow('2027-02-02T12:00:00+07:00');
    await refreshApp();
    expect(await archivedNames(data)).toEqual([]);
  });

  it('keeps its mark when the user archived it before its period ended', async () => {
    const data = await createBills(service);
    await pay(data);
    await startApp(data, '/categories');
    await press('Servis motor, Dari tagihan');
    await press('Arsipkan kategori');
    await press('Arsipkan');
    await press(/^Diarsipkan/);
    await press('Aktifkan Servis motor lagi');

    expect(await screen.findByLabelText('Servis motor, Dari tagihan')).toBeOnTheScreen();
    expect(screen.queryByText(/^Sekarang kategori biasa/)).toBeNull();
  });
});
