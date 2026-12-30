import { fireEvent, screen, within } from '@testing-library/react-native';
import { saveBill, type NewBill } from '@/data/bills/bills';
import { saveStartDay } from '@/data/budgets/startDay';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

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

const internet: NewBill = {
  ...electricity,
  id: 'internet',
  name: 'Internet',
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'internet-category' },
  schedule: { kind: 'monthly', day: 25 },
};

const motorcycle: NewBill = {
  ...electricity,
  id: 'motorcycle',
  name: 'Cicilan motor',
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: 'motorcycle-category' },
  schedule: { kind: 'monthly', day: 31 },
  payments: 12,
};

async function setUp(...bills: NewBill[]) {
  const fixtures = await createBudgetApp();
  await saveStartDay(fixtures.data, 25);
  for (const bill of bills) await saveBill(fixtures.data, bill, builtInIcons);
  return fixtures;
}

const lateOn = (day: number) =>
  Array.from({ length: day }, (_, index): NewBill => ({
    ...electricity,
    id: `late-${index}`,
    name: `Tagihan ${index + 1}`,
    budget: { type: 'none' },
  }));

describe('Beranda with bills', () => {
  it('shows only the parts of the user with records and no bill', async () => {
    const fixtures = await setUp();
    await spend(fixtures, 'food', 50_000);
    await startApp(fixtures.data);

    expect(await screen.findByText('Hari ini')).toBeOnTheScreen();
    expect(screen.queryByText('Perlu ditindak')).toBeNull();
    expect(screen.queryByText('Akan datang')).toBeNull();
    expect(screen.queryByLabelText(/^Senin 21/)).toBeNull();
    expect(screen.getByRole('tab', { name: 'Tagihan' })).toBeOnTheScreen();
  });

  it('shows a budget that needs attention and no part of bills', async () => {
    const fixtures = await setUp();
    await fixtures.limit('food', 1_000_000);
    await spend(fixtures, 'food', 1_070_000);
    await startApp(fixtures.data);

    expect(await screen.findByRole('button', { name: 'Perlu ditindak, 1' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Makan & Minum, /)).toBeOnTheScreen();
    expect(screen.queryByText('Akan datang')).toBeNull();
    expect(screen.queryByLabelText(/^Senin 21/)).toBeNull();
  });

  it('puts the late bill first in "Perlu ditindak" and the next ones in "Akan datang"', async () => {
    const fixtures = await setUp(motorcycle, electricity, internet);
    await fixtures.limit('food', 1_000_000);
    await fixtures.limit('shopping', 1_000_000);
    await spend(fixtures, 'food', 1_070_000);
    await spend(fixtures, 'shopping', 860_000);
    await startApp(fixtures.data);

    expect(await screen.findByRole('button', { name: 'Perlu ditindak, 3' })).toBeOnTheScreen();
    const rows = screen
      .getAllByRole('button', { name: /Terlambat|terpakai|hari lagi/ })
      .map(({ props }) => String(props.accessibilityLabel).replaceAll('\u00a0', ' '));
    expect(rows).toEqual([
      'Listrik, ! Terlambat 2 hari · 19 Des, Rp 485.000',
      expect.stringMatching(/^Makan & Minum, /),
      expect.stringMatching(/^Belanja Harian, /),
      'Internet, 25 Des · 4 hari lagi, Rp 350.000',
      'Cicilan motor, 31 Des · 10 hari lagi, Rp 620.000',
    ]);
    expect(screen.getByText('Akan datang')).toBeOnTheScreen();
    expect(screen.getByText('Rp 970.000')).toBeOnTheScreen();

    await press(/^Listrik, /);
    await expectPath(/^\/bills\/electricity$/);
  });

  it('marks the days of the week and tells them to a screen reader', async () => {
    const fixtures = await setUp(internet, motorcycle);
    await startApp(fixtures.data);

    expect(await screen.findByLabelText('Jumat 25, 1 jatuh tempo')).toBeOnTheScreen();
    expect(screen.getByLabelText('Senin 21, hari ini')).toBeOnTheScreen();
    expect(screen.getByLabelText('Minggu 27')).toBeOnTheScreen();
    expect(screen.getByText('Rp 970.000')).toBeOnTheScreen();
    expect(screen.queryByText('Perlu ditindak')).toBeNull();
  });

  it('does not show a due date after the next period', async () => {
    const fixtures = await setUp({
      ...electricity,
      schedule: { kind: 'once', date: parseLocalDate('2027-03-15') },
    });
    await startApp(fixtures.data);

    await fireEvent.press(await screen.findByRole('tab', { name: 'Tagihan' }));
    expect(await screen.findByLabelText('Belum dibayar, Rp 485.000')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Listrik, 15 Mar 2027/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Beranda' }));

    expect(await screen.findByText('Belum ada catatan')).toBeOnTheScreen();
    expect(screen.queryByText('Akan datang')).toBeNull();
    expect(screen.queryByLabelText(/^Senin 21/)).toBeNull();
  });
});

describe('the number of late bills in the menu', () => {
  it('shows and reads one late bill', async () => {
    const fixtures = await setUp(electricity);
    await startApp(fixtures.data);

    expect(await screen.findByRole('tab', { name: 'Tagihan, 1 terlambat' })).toBeOnTheScreen();
    expect(
      within(screen.getByRole('tab', { name: 'Tagihan, 1 terlambat' })).getByText('1'),
    ).toBeOnTheScreen();
  });

  it.each([
    [9, '9'],
    [10, '9+'],
  ])('shows %i late due dates as "%s"', async (count, shown) => {
    const fixtures = await setUp(...lateOn(count));
    await startApp(fixtures.data);

    const tab = await screen.findByRole('tab', { name: `Tagihan, ${count} terlambat` });
    expect(tab).toBeOnTheScreen();
    expect(within(tab).getByText(shown)).toBeOnTheScreen();
  });

  it.each(['/budgets', '/bills'])('shows the number on "%s"', async (path) => {
    const fixtures = await setUp(electricity);
    await startApp(fixtures.data, path);

    expect(await screen.findByRole('tab', { name: 'Tagihan, 1 terlambat' })).toBeOnTheScreen();
  });
});
