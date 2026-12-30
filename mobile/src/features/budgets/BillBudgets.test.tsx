import { fireEvent, screen, within } from '@testing-library/react-native';
import { changeBillDue, saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { saveLimit } from '@/data/budgets/limits';
import { saveStartDay } from '@/data/budgets/startDay';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRecord } from '@/data/records/recordRepository';
import type { BuiltInCategoryKey } from '@/data/types';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { expectPath, press, pressKeys, refreshApp, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import { topPage } from '@/test/topPage';

const electricity: NewBill = {
  id: 'electricity',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'electricity-category' },
  addsToLimit: false,
  reminder: null,
  schedule: { kind: 'monthly', day: 19 },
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

const inHouse = (fixtures: BudgetFixtures, bill: NewBill = electricity): NewBill => ({
  ...bill,
  budget: { type: 'existing', categoryId: fixtures.category('house') },
  addsToLimit: true,
});

const noon = (date: string) => `${date}T12:00:00+07:00`;
const today = noon('2026-12-21');
const nextPeriod = '2026-12-25';

async function setUp() {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow(noon('2026-11-01'));
  await saveStartDay(fixtures.data, 25);
  fixtures.data.setNow(today);
  return fixtures;
}

async function add({ data }: BudgetFixtures, bill: NewBill, on = noon('2026-12-01')) {
  data.setNow(on);
  await saveBill(data, bill, builtInIcons);
  data.setNow(today);
}

async function pay(
  { data }: BudgetFixtures,
  billId: string,
  key: string,
  amount: number,
  { on = today, total = null as number | null } = {},
) {
  data.setNow(on);
  const effects = await payBillDue(data, {
    billId,
    key: key as MonthKey,
    recordId: `payment-${billId}-${key}`,
    walletId: 'cash',
    cardWalletId: null,
    amount: rupiah(amount),
    total: total === null ? null : rupiah(total),
  });
  data.setNow(today);
  return effects;
}

async function fourCategories(fixtures: BudgetFixtures) {
  await limit(fixtures, 'food', 2_500_000);
  await limit(fixtures, 'shopping', 1_800_000);
  await limit(fixtures, 'transport', 1_200_000);
  await limit(fixtures, 'entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'shopping', 1_548_000);
  await spend(fixtures, 'transport', 860_000);
  await spend(fixtures, 'entertainment', 420_000);
}

const limit = (fixtures: BudgetFixtures, key: BuiltInCategoryKey, amount: number) =>
  fixtures.limit(key, amount, parseLocalDate('2026-11-25'));

const label = (start: string) => screen.findByLabelText(new RegExp(`^${start}`));

const categoryPage = (fixtures: BudgetFixtures, categoryId: string, period?: string) =>
  startApp(
    fixtures.data,
    `/budgets/${categoryId}${period === undefined ? '' : `?period=${period}`}`,
  );

describe('Anggaran with bills', () => {
  it('shows "Dari tagihan" and not the empty page with only a bill', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    await startApp(fixtures.data, '/budgets');

    expect(await screen.findByText('Dari tagihan')).toBeOnTheScreen();
    expect(screen.getByText('Batas Rp 485.000')).toBeOnTheScreen();
    expect(await label('Listrik, ! Belum dibayar · 19 Des')).toBeOnTheScreen();
    expect(screen.queryByText('Belum ada batas')).toBeNull();
    expect(screen.getByLabelText(/^Sisa keseluruhan, Rp.485\.000/)).toBeOnTheScreen();
  });

  it('shows one paid and one unpaid bill with the totals, and opens the page', async () => {
    const fixtures = await setUp();
    await fourCategories(fixtures);
    await add(fixtures, motorcycle, noon('2026-11-25'));
    await add(fixtures, electricity);
    await pay(fixtures, 'motorcycle', '2026-11', 620_000, { on: noon('2026-11-30') });
    await startApp(fixtures.data, '/budgets');

    expect(await screen.findByText('Batas Rp 1.105.000')).toBeOnTheScreen();
    expect(
      await label('Listrik, ! Belum dibayar · 19 Des, Terpakai Rp.0, dari Rp.485\\.000'),
    ).toBeOnTheScreen();
    expect(
      await label('Cicilan motor, Dibayar 30 Nov, Terpakai Rp.620\\.000, dari Rp.620\\.000'),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Sisa keseluruhan, Rp.1\.477\.000, Terpakai 81%, Rp.7\.605\.000/),
    ).toBeOnTheScreen();

    await fireEvent.press(await label('Listrik'));
    await expectPath(/^\/budgets\/electricity-category$/);
  });

  it('shows the paid bill on its page and in the summary', async () => {
    const fixtures = await setUp();
    await fourCategories(fixtures);
    await add(fixtures, motorcycle, noon('2026-11-25'));
    await add(fixtures, electricity);
    await pay(fixtures, 'motorcycle', '2026-11', 620_000, { on: noon('2026-11-30') });
    await pay(fixtures, 'electricity', '2026-12', 485_000);
    await startApp(fixtures.data, '/budgets');

    expect(await screen.findByLabelText(/^Sisa keseluruhan, Rp.992\.000/)).toBeOnTheScreen();
    await fireEvent.press(await label('Listrik'));

    expect(await label('Listrik, Terpakai 100%, Dibayar 21 Des, Sisa Rp.0')).toBeOnTheScreen();
    expect(within(topPage()).getByText('Terpakai Rp 485.000')).toBeOnTheScreen();
    expect(
      within(topPage()).getByText(
        'Pos memakai periode jatuh tempo. Laporan memakai tanggal dibayar.',
      ),
    ).toBeOnTheScreen();
    expect(within(topPage()).queryByRole('button', { name: 'Ubah batas' })).toBeNull();
    expect(within(topPage()).queryByText('Peringatan periode ini')).toBeNull();
  });

  it('keeps a partly paid bill unpaid', async () => {
    const fixtures = await setUp();
    await add(fixtures, motorcycle, noon('2026-11-25'));
    await pay(fixtures, 'motorcycle', '2026-11', 300_000);
    await categoryPage(fixtures, 'motorcycle-category');

    expect(
      await label(
        'Cicilan motor, Terpakai 48%, ! Belum dibayar · 30 Nov, Sisa Rp.320\\.000, Terpakai Rp.300\\.000',
      ),
    ).toBeOnTheScreen();
    expect(await label('Cicilan motor, Sisa Rp.320\\.000, Rp.620\\.000')).toBeOnTheScreen();
  });

  it('shows the sum of two bills of one category', async () => {
    const fixtures = await setUp();
    const budget = { type: 'existing', categoryId: fixtures.category('house') } as const;
    await add(fixtures, { ...electricity, budget });
    await add(fixtures, { ...internet, budget, schedule: { kind: 'monthly', day: 22 } });
    await startApp(fixtures.data, '/budgets');

    expect(await label('Rumah, ! Belum dibayar · 19 Des')).toBeOnTheScreen();
    expect(screen.getByText('Batas Rp 835.000')).toBeOnTheScreen();
  });

  it('shows a change of one bill in its period only', async () => {
    const fixtures = await setUp();
    const budget = { type: 'existing', categoryId: fixtures.category('house') } as const;
    const second = { ...internet, budget, schedule: { kind: 'monthly', day: 22 } } as const;
    await add(fixtures, { ...electricity, budget });
    await add(fixtures, second);
    await changeBillDue(
      fixtures.data,
      {
        billId: 'internet',
        key: '2026-12' as MonthKey,
        name: 'Internet',
        date: parseLocalDate('2026-12-22'),
        amount: rupiah(375_000),
        budget,
        addsToLimit: false,
        reminder: null,
      },
      builtInIcons,
    );
    await startApp(fixtures.data, '/budgets');

    expect(await screen.findByText('Batas Rp 860.000')).toBeOnTheScreen();
    await press('Periode berikutnya');
    expect(await screen.findByText('Batas Rp 835.000')).toBeOnTheScreen();
  });

  it('keeps each bill in one period after a new start day', async () => {
    const fixtures = await createBudgetApp();
    await saveBill(
      fixtures.data,
      { ...motorcycle, schedule: { kind: 'once', date: parseLocalDate('2026-12-31') } },
      builtInIcons,
    );
    fixtures.data.setNow(noon('2026-12-01'));
    await saveBill(fixtures.data, electricity, builtInIcons);
    fixtures.data.setNow(today);
    await saveStartDay(fixtures.data, 25);
    await startApp(fixtures.data, '/budgets');

    expect(await screen.findByText('Batas Rp 485.000')).toBeOnTheScreen();
    await press('Periode berikutnya');
    expect(await screen.findByText('Batas Rp 1.105.000')).toBeOnTheScreen();
  });

  it('opens a bill from the page of a category', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    await categoryPage(fixtures, 'electricity-category');

    await fireEvent.press(await label('Listrik, ! Belum dibayar · 19 Des, Rp.485\\.000'));

    await expectPath(/^\/bills\/electricity$/);
  });

  it('counts a bill and a purchase in one category', async () => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, inHouse(fixtures));
    await spend(fixtures, 'house', 200_000);
    await categoryPage(fixtures, fixtures.category('house'));

    expect(await label('Rumah, Terpakai 13%, Sisa Rp.1\\.285\\.000')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Masih ditagih, Rp.485\.000/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Bisa dipindah, Rp.800\.000/)).toBeOnTheScreen();
    expect(
      screen.getByText('Tagihan yang belum dibayar belum dihitung terpakai.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ubah batas' })).toBeOnTheScreen();
  });

  it('adds the payment to the use of the category', async () => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, inHouse(fixtures));
    await spend(fixtures, 'house', 200_000);
    await pay(fixtures, 'electricity', '2026-12', 485_000);
    await categoryPage(fixtures, fixtures.category('house'));

    expect(await label('Rumah, Terpakai 46%, Sisa Rp.800\\.000')).toBeOnTheScreen();
    expect(screen.getByText('Terpakai Rp 685.000')).toBeOnTheScreen();
    expect(screen.queryByText('Masih ditagih')).toBeNull();
  });

  it('shows a payment from before the period', async () => {
    const fixtures = await setUp();
    await add(fixtures, motorcycle);
    await pay(fixtures, 'motorcycle', '2026-12', 620_000);
    await categoryPage(fixtures, 'motorcycle-category', nextPeriod);

    expect(await label('Cicilan motor, Dibayar 21 Des, Rp.620\\.000')).toBeOnTheScreen();
    expect(screen.getByText('Terpakai Rp 620.000')).toBeOnTheScreen();
    expect(screen.getByText('Masuk periode 25 Des – 24 Jan.')).toBeOnTheScreen();
  });

  it('counts a late payment in the period of the due date', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    await pay(fixtures, 'electricity', '2026-12', 485_000, { on: noon('2026-12-27') });
    fixtures.data.setNow(noon('2026-12-28'));
    await categoryPage(fixtures, 'electricity-category', '2026-11-25');

    expect(await label('Listrik, Dibayar 27 Des, Rp.485\\.000')).toBeOnTheScreen();
    expect(screen.getByText('Terpakai Rp 485.000')).toBeOnTheScreen();
  });

  it('shows the sum of the bill in the next period without a limit of the user', async () => {
    const fixtures = await setUp();
    await add(fixtures, inHouse(fixtures));
    await categoryPage(fixtures, fixtures.category('house'), nextPeriod);

    expect(await screen.findByText('dari Rp 485.000')).toBeOnTheScreen();
  });
});

describe('the estimate of a changing bill', () => {
  const changing: NewBill = { ...electricity, isChanging: true };

  async function paidInNovember() {
    const fixtures = await setUp();
    await add(fixtures, changing, noon('2026-11-01'));
    await pay(fixtures, 'electricity', '2026-11', 485_000, {
      on: noon('2026-11-19'),
      total: 485_000,
    });
    return fixtures;
  }

  it('uses the last amount', async () => {
    const fixtures = await paidInNovember();
    await categoryPage(fixtures, 'electricity-category');

    expect(await screen.findByText('Perkiraan Rp 485.000')).toBeOnTheScreen();
    expect(
      screen.getByText('Batas memakai nominal terakhir. Disesuaikan saat nominal diisi.'),
    ).toBeOnTheScreen();
  });

  it('uses the real amount after the payment', async () => {
    const fixtures = await paidInNovember();
    await pay(fixtures, 'electricity', '2026-12', 512_000, { total: 512_000 });
    await categoryPage(fixtures, 'electricity-category');

    expect(await screen.findByText('dari Rp 512.000')).toBeOnTheScreen();
    expect(await label('Listrik, Terpakai 100%, Dibayar 21 Des, Sisa Rp.0')).toBeOnTheScreen();
    expect(screen.queryByText(/Perkiraan/)).toBeNull();
  });

  it('tells about the estimate of a new bill', async () => {
    const fixtures = await setUp();
    await add(fixtures, { ...motorcycle, isChanging: true });
    await categoryPage(fixtures, 'motorcycle-category', nextPeriod);

    expect(
      await screen.findByText(
        'Masuk periode 25 Des – 24 Jan. Perkiraan diganti saat nominal pertama diisi.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Perkiraan Rp 620.000')).toBeOnTheScreen();
  });

  it('has no limit without an estimate, and then the paid amount', async () => {
    const fixtures = await setUp();
    await add(fixtures, { ...motorcycle, isChanging: true, amount: null });
    await startApp(fixtures.data, `/budgets?period=${nextPeriod}`);

    await fireEvent.press(await label('Cicilan motor, ! Belum dibayar · 31 Des, Belum ada batas'));

    expect(
      await screen.findByText(
        'Batas ada setelah nominal pertama diisi. Masuk periode 25 Des – 24 Jan.',
      ),
    ).toBeOnTheScreen();
    expect(within(topPage()).getByText('Belum ada batas')).toBeOnTheScreen();

    await pay(fixtures, 'motorcycle', '2026-12', 600_000, { total: 600_000 });
    await refreshApp();

    expect(await screen.findByText('dari Rp 600.000')).toBeOnTheScreen();
  });
});

describe('the move with bills', () => {
  async function overFood() {
    const fixtures = await setUp();
    await limit(fixtures, 'food', 2_500_000);
    await limit(fixtures, 'entertainment', 1_000_000);
    await spend(fixtures, 'food', 2_680_000);
    return fixtures;
  }

  it('does not let the user select a budget with only an unpaid bill', async () => {
    const fixtures = await overFood();
    await add(fixtures, electricity);
    await startApp(fixtures.data, '/budgets');

    await press('Tutup Rp 180.000 dari Hiburan');

    expect(screen.getByText('Uang untuk tagihan tidak bisa dipindah.')).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: /^Listrik, Rp.485\.000 untuk tagihan/ }),
    ).toBeDisabled();
  });

  it('gives not more than the money for other things', async () => {
    const fixtures = await overFood();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, inHouse(fixtures));
    await startApp(fixtures.data, '/budgets');

    await press('Tutup Rp 180.000 dari Rumah');

    expect(
      screen.getByRole('radio', { name: /^Rumah, Bisa dipindah Rp.1\.000\.000/ }),
    ).toBeEnabled();
  });

  it('offers "Tambah batas" and no move for a budget with only a bill over its limit', async () => {
    const fixtures = await overFood();
    await add(fixtures, electricity);
    await pay(fixtures, 'electricity', '2026-12', 485_000);
    await saveRecord(
      fixtures.data,
      fixtures.expense({
        id: 'lamp',
        amount: rupiah(40_000),
        categoryId: 'electricity-category',
        date: parseLocalDate('2026-12-20'),
        name: 'Lampu',
      }),
    );
    await categoryPage(fixtures, 'electricity-category');

    expect(await label('Listrik, ! Melebihi batas · 108%, Lebih Rp.40\\.000')).toBeOnTheScreen();
    expect(
      screen.getByText('Batasnya dari tagihan, jadi tidak bisa ditutup dari kategori lain.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Tutup/ })).toBeNull();

    await press('Tambah batas');

    await expectPath(/^\/budgets\/limit$/);
  });
});

describe('the next period with a limit that the user adds', () => {
  it.each([
    ['Tambah batas', true, 'dari Rp 1.485.000'],
    ['Tetap', false, 'dari Rp 1.000.000'],
  ])('uses the answer "%s"', async (_answer, addsToLimit, shown) => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, { ...inHouse(fixtures), addsToLimit });
    fixtures.data.setNow(noon(nextPeriod));
    await categoryPage(fixtures, fixtures.category('house'));

    expect(await screen.findByText('dari Rp 485.000')).toBeOnTheScreen();

    await fixtures.limit('house', 1_000_000, parseLocalDate(nextPeriod));
    await refreshApp();

    expect(await screen.findByText(shown)).toBeOnTheScreen();
  });

  it('counts the payment in the kept limit', async () => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, { ...inHouse(fixtures), addsToLimit: false });
    await pay(fixtures, 'electricity', '2026-12', 485_000);
    await categoryPage(fixtures, fixtures.category('house'));

    expect(await screen.findByText('dari Rp 1.000.000')).toBeOnTheScreen();
    expect(screen.getByText('Terpakai Rp 485.000')).toBeOnTheScreen();
  });
});

describe('the reports and the wallet use the date of the payment', () => {
  const home = async () => {
    const card = await screen.findByRole('button', { name: /^Saldo pribadi/ });
    return String(card.props.accessibilityLabel).replaceAll('\u00a0', ' ');
  };

  it('pays "Cicilan motor" before its period starts', async () => {
    const fixtures = await setUp();
    await add(fixtures, motorcycle);
    await startApp(fixtures.data, '/bills/motorcycle?key=2026-12');
    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Tunai');
    await press('Catat pembayaran');
    await screen.findByLabelText('Cicilan ke-1, Lunas 21 Des');

    await screen.unmount();
    await startApp(fixtures.data, '/');
    expect(await home()).toBe(
      'Saldo pribadi Rp 9.380.000, 25 Nov – 24 Des, Masuk Rp 0, Keluar Rp 620.000',
    );

    await screen.unmount();
    await startApp(fixtures.data, '/budgets');
    expect(await screen.findByText('25 Nov – 24 Des')).toBeOnTheScreen();
    expect(screen.getByText('Belum ada batas')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Cicilan motor, /)).toBeNull();
    await press('Periode berikutnya');
    expect(await label('Cicilan motor, Dibayar 21 Des, Terpakai Rp.620\\.000')).toBeOnTheScreen();
  });

  it('pays "Listrik" late on 27 December', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    await pay(fixtures, 'electricity', '2026-12', 485_000, { on: noon('2026-12-27') });
    fixtures.data.setNow(noon('2026-12-28'));
    await startApp(fixtures.data, '/');

    expect(await home()).toBe(
      'Saldo pribadi Rp 9.515.000, 25 Des – 24 Jan, Masuk Rp 0, Keluar Rp 485.000',
    );
  });

  it('tells the period of the due date in the confirmation', async () => {
    const fixtures = await setUp();
    await add(fixtures, internet);
    await startApp(fixtures.data, '/bills/internet?key=2026-12');

    await press(/^Sudah dibayar /);

    expect(
      await screen.findByText('Rp 350.000 dihitung di periode 25 Des – 24 Jan.'),
    ).toBeOnTheScreen();
  });
});

it('copies only the limits of the user', async () => {
  const fixtures = await setUp();
  await limit(fixtures, 'house', 1_000_000);
  await add(fixtures, inHouse(fixtures));
  await add(fixtures, internet);
  await startApp(fixtures.data, `/budgets/limit?period=${nextPeriod}`);

  await press('Salin dari bulan lalu');

  expect(await screen.findByText('Salin batas dari bulan lalu?')).toBeOnTheScreen();
  expect(within(topPage()).getByText('Rp 1.000.000')).toBeOnTheScreen();
  expect(within(topPage()).queryByText('Internet')).toBeNull();

  await press('Salin batas');

  const house = fixtures.category('house');
  const next = await fixtures.read(parseLocalDate(nextPeriod));
  const limits = Object.fromEntries(
    next.budgets.map(({ category, use }) => [category.id, use.limit.amount / 100]),
  );
  expect(limits).toEqual({ [house]: 1_485_000, 'internet-category': 350_000 });
  expect(await label('Rumah, ')).toBeOnTheScreen();
  expect(await label('Internet, ')).toBeOnTheScreen();
});

describe('warnings with bills', () => {
  it('shows 100% and no warning for a paid bill in its own budget', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    const { warnings } = await pay(fixtures, 'electricity', '2026-12', 485_000);

    expect(warnings).toEqual([]);
    await categoryPage(fixtures, 'electricity-category');
    expect(await label('Listrik, Terpakai 100%, Dibayar 21 Des, Sisa Rp.0')).toBeOnTheScreen();
  });

  it('shows one warning for a bill in a budget with a limit of the user', async () => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, { ...inHouse(fixtures), addsToLimit: false });
    await spend(fixtures, 'house', 395_000);
    const { warnings } = await pay(fixtures, 'electricity', '2026-12', 485_000);
    const house = fixtures.category('house');

    expect(warnings.map(({ category }) => category.id)).toEqual([house]);
    await startApp(fixtures.data, `/budgets?warned=${house}`);

    expect(await screen.findByText('Rumah sudah 88%')).toBeOnTheScreen();
    expect(screen.getByText(/^Sisa Rp.120\.000 sampai/)).toBeOnTheScreen();
  });

  it('does not show a paid bill in "Perlu ditindak"', async () => {
    const fixtures = await setUp();
    await add(fixtures, motorcycle, noon('2026-11-25'));
    await pay(fixtures, 'motorcycle', '2026-11', 620_000, { on: noon('2026-11-30') });
    await startApp(fixtures.data);

    expect(await screen.findByText('Hari ini')).toBeOnTheScreen();
    expect(screen.queryByText('Perlu ditindak')).toBeNull();
  });
});

describe('an amount on top of the bills', () => {
  const changing: NewBill = { ...electricity, isChanging: true };
  const limitPage = (fixtures: BudgetFixtures, categoryId: string, period = '2026-11-25') =>
    startApp(fixtures.data, `/budgets/limit?period=${period}&category=${categoryId}`);

  async function addedToElectricity(bill: NewBill = electricity) {
    const fixtures = await setUp();
    await add(fixtures, bill);
    await saveLimit(fixtures.data, {
      categoryId: 'electricity-category',
      periodStart: parseLocalDate('2026-11-25'),
      amount: rupiah(40_000),
    });
    return fixtures;
  }

  const rows = (...values: readonly (readonly [string, string])[]) => {
    for (const [name, amount] of values) {
      expect(
        screen.getByLabelText(new RegExp(`^${name}, Rp.${amount.replace('.', '\\.')}$`)),
      ).toBeOnTheScreen();
    }
  };

  it('adds an amount to a budget with only a bill', async () => {
    const fixtures = await setUp();
    await add(fixtures, electricity);
    await pay(fixtures, 'electricity', '2026-12', 485_000);
    await saveRecord(
      fixtures.data,
      fixtures.expense({
        id: 'lamp',
        amount: rupiah(40_000),
        categoryId: 'electricity-category',
        date: parseLocalDate('2026-12-20'),
        name: 'Lampu',
      }),
    );
    await categoryPage(fixtures, 'electricity-category');

    await press('Tambah batas');
    expect(await screen.findByRole('header', { name: 'Tambah batas' })).toBeOnTheScreen();
    await press(/^Batas tambahan, /);
    await pressKeys('4', '0', '000');
    await press('Simpan');

    rows(['Dari tagihan', '485.000'], ['Tambahanmu', '40.000'], ['Batas jadi', '525.000']);
    expect(screen.queryByText(/periode ini$/)).toBeNull();

    await press('Simpan batas');

    await expectPath(/^\/budgets$/);
    await fireEvent.press(await label('Listrik, 100%, Sisa Rp.0'));

    expect(await screen.findByText('dari Rp 525.000')).toBeOnTheScreen();
    expect(screen.queryByText(/Melebihi batas/)).toBeNull();
  });

  it('keeps the addition when the changing bill gets its amount', async () => {
    const fixtures = await addedToElectricity(changing);
    await pay(fixtures, 'electricity', '2026-12', 512_000, { total: 512_000 });
    await limitPage(fixtures, 'electricity-category');

    expect(await label('Batas tambahan, Rp.40\\.000')).toBeOnTheScreen();
    rows(['Dari tagihan', '512.000'], ['Tambahanmu', '40.000'], ['Batas jadi', '552.000']);
  });

  it('removes the addition with "Hapus batas"', async () => {
    const fixtures = await addedToElectricity();
    await limitPage(fixtures, 'electricity-category');
    expect(await label('Batas tambahan, Rp.40\\.000')).toBeOnTheScreen();

    await press('Hapus batas');
    expect(await screen.findByText('Hapus batas Listrik?')).toBeOnTheScreen();
    await fireEvent.press(
      within(topPage()).getAllByRole('button', { name: 'Hapus batas' }).at(-1)!,
    );

    await expectPath(/^\/budgets$/);
    expect(await screen.findByText('Batas Rp 485.000')).toBeOnTheScreen();
  });

  it('asks for the full limit after "Tetap"', async () => {
    const fixtures = await setUp();
    await limit(fixtures, 'house', 1_000_000);
    await add(fixtures, { ...inHouse(fixtures), addsToLimit: false });
    await limitPage(fixtures, fixtures.category('house'));

    expect(await label('Batas, Rp.1\\.000\\.000')).toBeOnTheScreen();
    expect(screen.queryByText('Tambahanmu')).toBeNull();
    expect(screen.queryByText('Batas jadi')).toBeNull();
  });
});
