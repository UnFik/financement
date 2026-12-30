import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { listBills, saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { builtInIcons } from '@/data/categories/builtInCategories';
import type { Driver } from '@/data/database/types';
import { changeRecord, getRecord, saveRecord } from '@/data/records/recordRepository';
import { getPeriodTotals } from '@/data/records/recordTotals';
import { deleteRecord, listDeletedRecords, restoreRecord } from '@/data/records/trash';
import { completeIntroduction } from '@/data/settings/introduction';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures } from '@/test/budgetFixtures';
import { createNodeDriver } from '@/test/nodeDriver';
import { pressTogether } from '@/test/pressTogether';
import { resetWindow, setWindow } from '@/test/setWindow';
import { choose, enterText, press, pressKeys, refreshApp, startApp } from '@/test/startApp';

const AFTERNOON = 'T09:00:00+07:00';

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

const changingElectricity: NewBill = { ...electricity, isChanging: true };

const water: NewBill = {
  ...changingElectricity,
  id: 'water',
  name: 'Air',
  amount: null,
  budget: { type: 'new', categoryId: 'water-category' },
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

const cardBill: NewBill = {
  ...electricity,
  id: 'card-bill',
  name: 'Kartu kredit',
  amount: rupiah(500_000),
  budget: { type: 'none' },
};

async function createApp(bill: NewBill, addedOn = '2026-12-01', driver?: Driver) {
  const fixtures = await createBudgetFixtures(driver);
  const { data } = fixtures;
  await completeIntroduction(data, {
    id: 'main',
    name: 'Rekening Utama',
    type: 'bank',
    shownOpeningBalance: rupiah(5_000_000),
    openingDate: parseLocalDate('2026-09-01'),
  });
  data.setNow(`${addedOn}${AFTERNOON}`);
  await saveBill(data, bill, builtInIcons);
  data.setNow(`2026-12-21${AFTERNOON}`);

  const pay = async (key: MonthKey, recordId: string, whole: number, on = '2026-12-21') => {
    data.setNow(`${on}${AFTERNOON}`);
    await payBillDue(data, {
      billId: bill.id,
      key,
      recordId,
      walletId: 'main',
      cardWalletId: null,
      amount: rupiah(whole),
      total: null,
    });
    data.setNow(`2026-12-21${AFTERNOON}`);
  };
  const recordIds = async () =>
    (await listBills(data)).bills.flatMap(({ payments }) =>
      payments.map(({ values }) => values.record_id),
    );
  const open = (key: MonthKey) => startApp(data, `/bills/${bill.id}?key=${key}`);

  return { ...fixtures, pay, recordIds, open };
}

async function createMotorcycle() {
  const app = await createApp(motorcycle, '2026-09-01');
  await app.pay('2026-09', 'first', 620_000, '2026-09-30');
  await app.pay('2026-10', 'second', 620_000, '2026-10-31');
  await app.pay('2026-11', 'third', 620_000, '2026-11-30');
  return app;
}

const showDue = (key: MonthKey) => act(async () => router.setParams({ key }));

const balance = (amount: number) => rupiah(amount);
const sheetIsClosed = () =>
  waitFor(() => expect(screen.queryByText('Catat pembayaran Listrik?')).toBeNull());

async function takeBackNewest() {
  const [newest] = await screen.findAllByRole('button', { name: /^Batalkan tanda bayar / });
  await fireEvent.press(newest!);
}

async function typePart(digits: string) {
  await press(/^Dibayar, /);
  await pressKeys(...digits);
  await press('Simpan');
}

afterEach(resetWindow);

describe('"Sudah dibayar"', () => {
  it('pays "Listrik" and makes one expense', async () => {
    const { data, balanceOf, recordIds, open } = await createApp(electricity);
    await setWindow({ fontScale: 2 });
    await open('2026-12');

    await press(/^Sudah dibayar /);
    expect(await screen.findByText('Catat pembayaran Listrik?')).toBeOnTheScreen();
    expect(screen.getByText('Rp 485.000 dihitung di periode 1–31 Des.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dari dompet, Rekening Utama')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Pos anggaran, Listrik')).toBeOnTheScreen();
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    await sheetIsClosed();
    expect(await balanceOf('main')).toEqual(balance(4_515_000));
    const [recordId] = await recordIds();
    expect(await getRecord(data, recordId!)).toMatchObject({
      kind: 'expense',
      amount: rupiah(485_000),
      date: '2026-12-21',
      category: { id: 'electricity-category' },
    });
  });

  it('makes one record after two fast taps', async () => {
    const { balanceOf, recordIds, open } = await createApp(electricity);
    await open('2026-12');

    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await pressTogether('Catat pembayaran', 'Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await recordIds()).toHaveLength(1);
    expect(await balanceOf('main')).toEqual(balance(4_515_000));
    await showDue('2027-01');
    expect(await screen.findByLabelText('Jatuh tempo, 19 Jan 2027')).toBeOnTheScreen();
    expect(screen.queryByText(/^Lunas/)).toBeNull();
  });

  it('changes nothing after "Batal"', async () => {
    const { recordIds, open } = await createApp(electricity);
    await open('2026-12');

    await press(/^Sudah dibayar /);
    await press('Batal');

    await sheetIsClosed();
    expect(screen.getByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(await recordIds()).toHaveLength(0);
  });

  it('warns about a budget that the payment fills', async () => {
    const { category, limit, expense, data } = await createApp(cardBill);
    await limit('house', 1_000_000);
    await saveRecord(
      data,
      expense({
        id: 'rent',
        amount: rupiah(395_000),
        walletId: 'main',
        categoryId: category('house'),
      }),
    );
    data.setNow(`2026-12-01${AFTERNOON}`);
    await saveBill(
      data,
      { ...electricity, budget: { type: 'existing', categoryId: category('house') } },
      builtInIcons,
    );
    data.setNow(`2026-12-21${AFTERNOON}`);
    await startApp(data, '/bills/electricity?key=2026-12');

    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await press('Catat pembayaran');

    expect(await screen.findByText(/Rumah.*88%/)).toBeOnTheScreen();
    expect(screen.getByText(/Sisa Rp\s120\.000/)).toBeOnTheScreen();
  });

  it('pays from the list and from the empty history', async () => {
    const { data } = await createApp(electricity);
    await startApp(data, '/bills');

    await press(/^Sudah dibayar /);
    expect(await screen.findByText('Catat pembayaran Listrik?')).toBeOnTheScreen();
    await press('Batal');
    await press(/^Listrik, Terlambat/);
    expect(await screen.findByText('Belum ada pembayaran')).toBeOnTheScreen();
    expect(screen.getByText('Catat setelah kamu membayar.')).toBeOnTheScreen();
    await press('Catat pembayaran');
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
  });
});

describe('the amount of a changing bill', () => {
  it('takes a higher amount and uses it as the next estimate', async () => {
    const { balanceOf, pay, open } = await createApp(changingElectricity, '2026-11-01');
    await pay('2026-11', 'november', 485_000, '2026-11-19');
    await open('2026-12');

    await press(/^Sudah dibayar /);
    expect(await screen.findByText('Ubah nominalnya kalau tagihannya berbeda.')).toBeOnTheScreen();
    await press('Nominal, Rp 485.000');
    expect(await screen.findByText('Nominal terakhir Rp 485.000.')).toBeOnTheScreen();
    await pressKeys(...Array<string>(6).fill('Hapus angka'), ...'512000');
    await press('Simpan');
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(5_000_000 - 485_000 - 512_000));
    await showDue('2027-01');
    expect(await screen.findByLabelText('Nominal, Perkiraan')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Listrik, .*, Rp\s512\.000$/)).toBeOnTheScreen();
  });

  it('asks for the first amount and saves nothing without it', async () => {
    const { balanceOf, recordIds, open } = await createApp(water);
    await open('2026-12');

    await press(/^Sudah dibayar /);
    expect(await screen.findByText('Isi nominal sesuai tagihan bulan ini.')).toBeOnTheScreen();
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await press('Catat pembayaran');
    expect(await screen.findByLabelText('Nominal: Isi nominal yang dibayar.')).toBeOnTheScreen();
    expect(await recordIds()).toHaveLength(0);

    await press('Nominal, Isi nominal');
    expect(await screen.findByText('Belum ada nominal bulan lalu.')).toBeOnTheScreen();
    await pressKeys(...'96000');
    await press('Simpan');
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(4_904_000));
    await showDue('2027-01');
    expect(await screen.findByLabelText('Nominal, Perkiraan')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Air, .*, Rp\s96\.000$/)).toBeOnTheScreen();
  });
});

describe('"Bayar sebagian"', () => {
  it('pays a part and then the rest of an installment', async () => {
    const { balanceOf, recordIds, open } = await createMotorcycle();
    await setWindow({ fontScale: 2 });
    await open('2026-12');

    await press('Bayar sebagian');
    await screen.findByLabelText('Dompet, Rekening Utama');
    await typePart('300000');
    expect(await screen.findByLabelText('Sisa, belum lunas, Rp 320.000')).toBeOnTheScreen();
    await press('Catat sebagian');

    await press('Bayar sisa Rp 320.000');
    expect(await screen.findByText('Bayar sisa cicilan')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sudah dibayar, Rp 300.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sisa setelah ini, Rp 0')).toBeOnTheScreen();
    await screen.findByLabelText('Dompet, Rekening Utama');
    await press('Lunasi cicilan ke-4');

    expect(await screen.findByLabelText('Cicilan ke-4, Lunas 21 Des')).toBeOnTheScreen();
    expect(
      await screen.findByLabelText('Cicilan ke-4, 21 Des, dua kali bayar, Rp 620.000'),
    ).toBeOnTheScreen();
    expect(await recordIds()).toHaveLength(5);
    expect(await balanceOf('main')).toEqual(balance(5_000_000 - 4 * 620_000));
  });

  it('keeps an amount that is more than the rest and saves nothing', async () => {
    const { pay, recordIds, open } = await createMotorcycle();
    await pay('2026-12', 'part', 300_000);
    await open('2026-12');

    await press('Bayar sisa Rp 320.000');
    await screen.findByLabelText('Dompet, Rekening Utama');
    await press('Dibayar, Rp 320.000');
    await pressKeys(...Array<string>(6).fill('Hapus angka'), ...'320001');
    await press('Simpan');
    await press('Lunasi cicilan ke-4');

    expect(
      await screen.findByLabelText('Dibayar: Isi paling banyak Rp 320.000.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Dibayar, Rp 320.001')).toBeOnTheScreen();
    expect(await recordIds()).toHaveLength(4);
  });

  it('shows a late bill with a part', async () => {
    const { data, pay, open } = await createMotorcycle();
    await pay('2026-12', 'part', 300_000);
    data.setNow(`2027-01-02${AFTERNOON}`);
    await open('2026-12');

    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(screen.getByText('Bayar sisa Rp 320.000')).toBeOnTheScreen();
  });

  it('asks for the full amount of a changing bill', async () => {
    const { balanceOf, open } = await createApp(changingElectricity);
    await open('2026-12');

    await press('Bayar sebagian');
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    expect(screen.getByLabelText('Nominal, Rp 485.000')).toBeOnTheScreen();
    await typePart('200000');
    await press('Catat sebagian');

    expect(await screen.findByText('Bayar sisa Rp 285.000')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(4_800_000));
  });
});

describe('"Batalkan tanda bayar"', () => {
  it('takes "Listrik" back after a confirmation', async () => {
    const { data, balanceOf, read, pay, open } = await createApp(electricity);
    await pay('2026-12', 'december', 485_000);
    await open('2026-12');

    await press(/^Batalkan tanda bayar /);
    expect(
      await screen.findByText(
        'Listrik kembali belum dibayar. Pengeluaran Rp 485.000 ikut dibatalkan.',
      ),
    ).toBeOnTheScreen();
    await press('Batalkan tanda bayar');

    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(5_000_000));
    expect(await listDeletedRecords(data)).toHaveLength(1);
    const budget = (await read()).budgets.find(
      ({ category }) => category.id === 'electricity-category',
    );
    expect(budget?.use.used).toEqual(rupiah(0));
  });

  it('takes back only the selected payment', async () => {
    const { data, pay, open } = await createMotorcycle();
    await pay('2026-12', 'part', 300_000);
    await pay('2026-12', 'rest', 320_000);
    await open('2026-12');

    await screen.findByLabelText('Cicilan ke-4, 21 Des, dua kali bayar, Rp 620.000');
    await takeBackNewest();
    await choose(/^21 Des, .*Rp\s320\.000/);
    expect(
      await screen.findByText(
        'Cicilan motor kembali belum dibayar. Pengeluaran Rp 320.000 ikut dibatalkan.',
      ),
    ).toBeOnTheScreen();
    await press('Batalkan tanda bayar');

    expect(await screen.findByText('Bayar sisa Rp 320.000')).toBeOnTheScreen();
    expect(await listDeletedRecords(data)).toHaveLength(1);
    expect(await getRecord(data, 'part')).not.toBeNull();
    expect(await getRecord(data, 'rest')).toBeNull();
  });

  it('keeps the payment after "Kembali"', async () => {
    const { balanceOf, pay, open } = await createApp(electricity);
    await pay('2026-12', 'december', 485_000);
    await open('2026-12');

    await press(/^Batalkan tanda bayar /);
    await press('Kembali');

    expect(screen.getByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(4_515_000));
  });
});

describe('the buttons of a payment with a screen reader', () => {
  it('names the bill and its date on the two buttons', async () => {
    const { open } = await createApp(electricity);
    await open('2026-12');

    await press('Sudah dibayar Listrik 19 Desember 2026');
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await press('Catat pembayaran');

    expect(
      await screen.findByRole('button', {
        name: 'Batalkan tanda bayar Listrik 19 Desember 2026',
      }),
    ).toBeOnTheScreen();
  });

  it('names the bill and its date on the button of the list', async () => {
    const { data } = await createApp(electricity);
    await startApp(data, '/bills');

    expect(
      await screen.findByRole('button', { name: 'Sudah dibayar Listrik 19 Desember 2026' }),
    ).toBeOnTheScreen();
  });
});

describe('a payment that changes in "Transaksi"', () => {
  it('follows a deletion and a restore', async () => {
    const { data, balanceOf, pay, open } = await createApp(electricity);
    await pay('2026-12', 'december', 485_000);
    await open('2026-12');
    await screen.findByText('Lunas · dibayar 21 Des');

    await deleteRecord(data, 'december');
    await refreshApp();
    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    await restoreRecord(data, 'december');
    await refreshApp();

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(4_515_000));
  });

  it('follows a lower amount', async () => {
    const { data, pay, open } = await createMotorcycle();
    await pay('2026-12', 'december', 620_000);
    await open('2026-12');
    await screen.findByLabelText('Cicilan ke-4, Lunas 21 Des');

    const record = (await getRecord(data, 'december'))!;
    await changeRecord(data, {
      id: 'december',
      type: 'expense',
      amount: rupiah(600_000),
      name: 'Cicilan motor',
      date: record.date,
      walletId: 'main',
      categoryId: 'motorcycle-category',
    });
    await refreshApp();

    expect(await screen.findByText('Bayar sisa Rp 20.000')).toBeOnTheScreen();
  });

  it('follows an earlier date', async () => {
    const { data, pay, open } = await createApp(electricity);
    await pay('2026-12', 'december', 485_000);
    await open('2026-12');
    await screen.findByText('Lunas · dibayar 21 Des');

    await changeRecord(data, {
      id: 'december',
      type: 'expense',
      amount: rupiah(485_000),
      name: 'Listrik',
      date: parseLocalDate('2026-12-20'),
      walletId: 'main',
      categoryId: 'electricity-category',
    });
    await refreshApp();

    expect(await screen.findByText('Lunas · dibayar 20 Des')).toBeOnTheScreen();
  });
});

describe('a credit card bill', () => {
  it('pays the card with a transfer', async () => {
    const { data, addWallet, expense, balanceOf, recordIds, open } = await createApp(cardBill);
    await addWallet('card', 0, { name: 'Kartu pribadi', type: 'credit_card' });
    await saveRecord(data, expense({ id: 'shop', amount: rupiah(500_000), walletId: 'card' }));
    await open('2026-12');

    await press(/^Sudah dibayar /);
    expect(
      await screen.findByText('Dicatat sebagai transfer, bukan pengeluaran.'),
    ).toBeOnTheScreen();
    expect(await screen.findByLabelText('Ke kartu kredit, Kartu pribadi')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dari dompet, Rekening Utama')).toBeOnTheScreen();
    await press('Ke kartu kredit, Kartu pribadi');
    expect(await screen.findByText('Pilih kartu yang dibayar.')).toBeOnTheScreen();
    await press('Tutup');
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await balanceOf('main')).toEqual(balance(4_500_000));
    expect((await balanceOf('card'))?.amount).toBe(0);
    const [recordId] = await recordIds();
    expect(await getRecord(data, recordId!)).toMatchObject({ kind: 'transfer' });
    const period = { start: parseLocalDate('2026-12-01'), end: parseLocalDate('2026-12-31') };
    expect(await getPeriodTotals(data, period)).toMatchObject({ moneyOut: rupiah(500_000) });
  });

  it('shows how to add a card when there is none', async () => {
    const { open } = await createApp(cardBill);
    await open('2026-12');

    await press(/^Sudah dibayar /);

    expect(await screen.findByText('Tambah kartunya dulu supaya bisa dicatat.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ke kartu kredit, Belum ada kartu')).toBeOnTheScreen();
    await press('Tambah kartu kredit');
    await press('Jenis, Tunai');
    await choose(/^Kartu kredit/);
    await enterText('Nama dompet', 'Kartu pribadi');
    await press('Simpan');

    expect(await screen.findByLabelText('Ke kartu kredit, Kartu pribadi')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dari dompet, Rekening Utama')).toBeOnTheScreen();
  });
});

describe('"Riwayat pembayaran"', () => {
  it('shows the newest payment first', async () => {
    const { open } = await createMotorcycle();
    await open('2026-12');

    await screen.findByLabelText('Cicilan ke-1, 30 Sep, Rp 620.000');
    const rows = screen
      .getAllByLabelText(/^Cicilan ke-\d+, /)
      .map(({ props }) => (props.accessibilityLabel as string).replaceAll('\u00a0', ' '));
    expect(rows).toEqual([
      'Cicilan ke-3, 30 Nov, Rp 620.000',
      'Cicilan ke-2, 31 Okt, Rp 620.000',
      'Cicilan ke-1, 30 Sep, Rp 620.000',
    ]);
  });
});

function createStoppingDriver() {
  const base = createNodeDriver();
  let stopAt: RegExp | null = null;
  let hasStopped = false;
  const step = (source: string) => {
    if (!stopAt?.test(source)) return Promise.resolve();
    stopAt = null;
    hasStopped = true;
    return Promise.reject(new Error('disk I/O error'));
  };
  const driver: Driver = {
    execute: (source) => step(source).then(() => base.execute(source)),
    run: (source, params) => step(source).then(() => base.run(source, params)),
    first: <Row,>(source: string, params?: Parameters<Driver['first']>[1]) =>
      step(source).then(() => base.first<Row>(source, params)),
    all: <Row,>(source: string, params?: Parameters<Driver['all']>[1]) =>
      step(source).then(() => base.all<Row>(source, params)),
    close: base.close,
  };
  return {
    driver,
    stopAt: (source: RegExp) => {
      stopAt = source;
    },
    hasStopped: () => hasStopped,
  };
}

describe('the app stops during the payment', () => {
  it.each([
    ['the record', /^INSERT INTO records/],
    ['the payment', /^INSERT INTO bill_payments/],
    ['the budget mark', /^UPDATE bill_payments/],
    ['the end', /^COMMIT/],
  ])('shows an open bill without a record after a stop at %s', async (_step, source) => {
    const stopping = createStoppingDriver();
    const app = await createApp(electricity, '2026-12-01', stopping.driver);
    await app.open('2026-12');
    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Rekening Utama');

    stopping.stopAt(source);
    await press('Catat pembayaran');
    await waitFor(() => expect(stopping.hasStopped()).toBe(true));
    await screen.unmount();
    await app.open('2026-12');

    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(await app.rows('SELECT id FROM records')).toHaveLength(0);
  });

  it('shows a paid bill with its record after a stop that follows the save', async () => {
    const app = await createApp(electricity);
    await app.open('2026-12');
    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Rekening Utama');
    await press('Catat pembayaran');
    await waitFor(() => expect(screen.queryByText('Catat pembayaran Listrik?')).toBeNull());
    await screen.unmount();
    await app.open('2026-12');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(await app.rows('SELECT id FROM records')).toHaveLength(1);
  });
});
