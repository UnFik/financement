import { screen, waitFor } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { saveBill, skipBillDue, stopBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { routineRecordId } from '@/data/routines/ids';
import { saveRoutine, skipRoutinePeriod, stopRoutine } from '@/data/routines/routines';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { deleteRecord } from '@/data/records/trash';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { findRowsThatCannotWrap } from '@/test/rowWrap';
import { findAccessProblems } from '@/test/screenAccess';
import { resetWindow, setWindow } from '@/test/setWindow';
import { createBudgetApp } from '@/test/startBudgets';
import { press, startApp } from '@/test/startApp';

const at = (date: string) => `${date}T09:00:00+07:00`;

const electricity: NewBill = {
  id: 'electricity',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'electricity-category' },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

const bill = (id: string, name: string, changes: Partial<NewBill>): NewBill => ({
  ...electricity,
  id,
  name,
  budget: { type: 'new', categoryId: `${id}-category` },
  ...changes,
});

async function createLateBill() {
  const { data } = await createBudgetApp();
  data.setNow(at('2026-12-01'));
  await saveBill(data, electricity, builtInIcons);
  data.setNow(at('2026-12-21'));
  return data;
}

async function createFilledApp() {
  const fixtures = await createBudgetApp();
  const { data, category, limit } = fixtures;
  data.setNow(at('2026-11-01'));
  await saveBill(data, electricity, builtInIcons);
  const others = [
    bill('motorcycle', 'Cicilan motor', { schedule: { kind: 'monthly', day: 28 }, payments: 12 }),
    bill('water', 'Air', {
      isChanging: true,
      amount: null,
      schedule: { kind: 'monthly', day: 25 },
    }),
    bill('tax', 'Pajak', { schedule: { kind: 'once', date: parseLocalDate('2026-11-05') } }),
    bill('internet', 'Internet', { schedule: { kind: 'monthly', day: 27 } }),
  ];
  for (const other of others) await saveBill(data, other, builtInIcons);
  const routine = {
    type: 'income',
    name: 'Gaji',
    amount: rupiah(5_000_000),
    day: 25,
    categoryId: category('salary'),
    walletId: 'cash',
    toWalletId: null,
  } as const;
  await saveRoutine(data, { ...routine, id: 'salary' });
  await saveRoutine(data, { ...routine, id: 'bonus', name: 'Bonus' });

  data.setNow(at('2026-12-21'));
  const pay = (billId: string, recordId: string, whole: number) =>
    payBillDue(data, {
      billId,
      key: '2026-11',
      recordId,
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(whole),
      total: null,
    });
  await pay('electricity', 'electricity-record', 485_000);
  await pay('tax', 'tax-record', 485_000);
  await pay('motorcycle', 'motorcycle-record', 200_000);
  await pay('water', 'water-record', 90_000);
  await skipBillDue(data, { billId: 'internet', key: '2026-11' });
  await stopBill(data, 'internet');
  await confirmRoutinePeriod(data, {
    routineId: 'salary',
    key: '2026-11',
    amount: rupiah(5_000_000),
  });
  await skipRoutinePeriod(data, { routineId: 'bonus', key: '2026-11' });
  await stopRoutine(data, 'bonus');
  await deleteRecord(data, 'water-record');
  await limit('food', 100_000);
  return data;
}

const FILTER_CHIPS = ['Desember', 'Dompet', 'Kategori'];

const textThatCanBeCut = () =>
  screen.container
    .queryAll(
      ({ type, props }) =>
        type === 'Text' && props.numberOfLines !== undefined && !props.adjustsFontSizeToFit,
    )
    .map(({ children }) => children.join(''))
    .filter((text) => !FILTER_CHIPS.includes(text));

const problems = () => [
  ...findAccessProblems(),
  ...findRowsThatCannotWrap(),
  ...textThatCanBeCut(),
];

afterEach(() => {
  jest.mocked(useColorScheme).mockReturnValue('light');
  return resetWindow();
});

describe.each(['light', 'dark'] as const)('a state of a bill without colour, %s', (scheme) => {
  beforeEach(() => jest.mocked(useColorScheme).mockReturnValue(scheme));

  it('tells the late bill apart by its text', async () => {
    const data = await createLateBill();
    await saveBill(
      data,
      bill('internet', 'Internet', { schedule: { kind: 'monthly', day: 25 } }),
      builtInIcons,
    );
    await startApp(data, '/bills');

    expect(
      await screen.findByLabelText(/^Listrik, Terlambat 2 hari.*Rp\s485\.000$/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Terlambat 2 hari/)).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Internet.*Terlambat/)).toBeNull();
  });

  it('keeps the amounts and the two actions with the largest text', async () => {
    await setWindow({ fontScale: 2 });
    const data = await createLateBill();
    await startApp(data, '/bills');

    expect(await screen.findByLabelText(/^Listrik, .*Rp\s485\.000$/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Sudah dibayar / })).toBeEnabled();
    expect(problems()).toEqual([]);

    await press(/^Listrik, /);

    expect(await screen.findByRole('button', { name: 'Lewati periode ini' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Sudah dibayar / })).toBeEnabled();
    expect(screen.getAllByText(/Rp\s485\.000/).length).toBeGreaterThan(0);
    expect(problems()).toEqual([]);

    await press(/^Sudah dibayar /);

    expect(await screen.findByLabelText(/^Dari dompet/)).toBeOnTheScreen();
    expect(problems()).toEqual([]);
  });

  it('shows the four names and the late number in the menu with the largest text', async () => {
    await setWindow({ fontScale: 2 });
    await startApp(await createLateBill(), '/bills');

    expect(await screen.findByRole('tab', { name: 'Tagihan, 1 terlambat' })).toBeSelected();
    for (const name of ['Beranda', 'Anggaran', 'Laporan']) {
      expect(screen.getByRole('tab', { name })).not.toBeSelected();
    }
    for (const name of ['Beranda', 'Anggaran', 'Tagihan', 'Laporan']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(problems()).toEqual([]);
  });
});

const pages = [
  ['/', 'Listrik'],
  ['/bills', 'Listrik'],
  ['/bills/new', 'Tambah tagihan'],
  ['/bills/electricity', 'Ubah tagihan'],
  ['/bills/electricity/edit', 'Listrik'],
  ['/bills/electricity/part?key=2026-12', 'Listrik'],
  ['/bills/motorcycle', 'Cicilan motor'],
  ['/bills/water', 'Air'],
  ['/bills/tax', 'Pajak'],
  ['/bills/internet', 'Internet'],
  ['/routines', 'Gaji'],
  ['/routines/new', 'Nama'],
  ['/routines/salary', 'Gaji'],
  ['/routines/bonus', 'Bonus'],
  ['/budgets', /Tagihan|tagihan/],
  ['/budgets/electricity-category', 'Listrik'],
  ['/budgets/limit?categoryId=electricity-category', /Batas/],
  ['/categories', 'Listrik'],
  ['/categories/electricity-category', /Listrik/],
  ['/records', /Listrik/],
  ['/records/electricity-record', /Listrik/],
  [`/records/${routineRecordId('salary', '2026-11')}`, /Gaji/],
  ['/trash', /Air/],
] as const;

it('reads the total of the coming bills with its heading', async () => {
  await startApp(await createFilledApp());

  expect(await screen.findByRole('header', { name: /^Akan datang, Rp\s/ })).toBeOnTheScreen();
});

describe('the pages with bills with the largest text', () => {
  beforeEach(() => setWindow({ fontScale: 2 }));

  it.each(pages)('%s has names, rows that wrap and full text', async (url, text) => {
    await startApp(await createFilledApp(), url);

    await waitFor(() =>
      expect(
        screen.queryAllByText(text).length +
          screen.queryAllByLabelText(text).length +
          screen.queryAllByDisplayValue(text).length,
      ).toBeGreaterThan(0),
    );
    expect(problems()).toEqual([]);
  });
});
