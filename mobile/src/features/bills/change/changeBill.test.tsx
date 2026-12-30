import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo } from 'react-native';
import {
  changeBillDue,
  listBills,
  saveBill,
  skipBillDue,
  stopBill,
  type NewBill,
} from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { saveStartDay } from '@/data/budgets/startDay';
import { builtInIcons } from '@/data/categories/builtInCategories';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { statesOf } from '@/features/bills/billViews';
import { pressTogether } from '@/test/pressTogether';
import { createBudgetApp } from '@/test/startBudgets';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';

const MORNING = 'T09:00:00+07:00';
const TODAY = parseLocalDate('2026-12-21');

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

const internet: NewBill = {
  ...electricity,
  id: 'internet',
  name: 'Internet',
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'internet-category' },
  schedule: { kind: 'monthly', day: 25 },
};

async function createApp(bill: NewBill, { addedOn = '2026-12-01', startDay = 1 } = {}) {
  const app = await createBudgetApp();
  const { data } = app;
  if (startDay !== 1) {
    data.setNow(`2026-10-01${MORNING}`);
    await saveStartDay(data, startDay);
  }
  data.setNow(`${addedOn}${MORNING}`);
  await saveBill(data, bill, builtInIcons);
  data.setNow(`2026-12-21${MORNING}`);

  const pay = async (key: MonthKey, whole: number, on = '2026-12-21') => {
    data.setNow(`${on}${MORNING}`);
    await payBillDue(data, {
      billId: bill.id,
      key,
      recordId: `${bill.id}-${key}`,
      walletId: 'cash',
      cardWalletId: null,
      amount: rupiah(whole),
      total: null,
    });
    data.setNow(`2026-12-21${MORNING}`);
  };
  const skip = (key: MonthKey) => skipBillDue(data, { billId: bill.id, key });
  const stop = () => stopBill(data, bill.id);
  const dues = async () => statesOf((await listBills(data)).bills[0]!, TODAY);
  const dueOf = async (key: MonthKey) => (await dues()).find((due) => due.key === key);
  const limit = async (start: string) => {
    const { budgets } = await app.read(parseLocalDate(start));
    const found = budgets.find(({ category }) => category.id === `${bill.id}-category`);
    return found ? found.use.limit.amount / 100 : 0;
  };
  const records = () => app.rows('SELECT id FROM records');
  const open = (key: MonthKey = '2026-12') => startApp(data, `/bills/${bill.id}?key=${key}`);

  return { ...app, pay, skip, stop, dues, dueOf, limit, records, open };
}

async function openChange() {
  await press('Ubah tagihan');
  await screen.findByLabelText('Nama');
}

async function typeAmount(...keys: string[]) {
  await press(/^Nominal/);
  await pressKeys(...Array<string>(8).fill('Hapus angka'), ...keys, 'Simpan');
}

async function selectDay(day: number) {
  await press(/^Jadwal/);
  await choose(/^Bulanan/);
  await choose(`Tanggal ${day}`);
  await press(`Pakai tanggal ${day}`);
}

const amountAndDate = async (dues: () => Promise<ReturnType<typeof statesOf>>) =>
  (await dues()).slice(0, 4).map(({ date, amount }) => [date, amount?.amount]);

const SKIPPED_ROW = '19 Desember 2026, dilewati, tidak ada yang dicatat';
const TAKE_BACK = 'Batal lewati Listrik 19 Desember 2026, Rp 485.000';
const RESTORED = 'Listrik 19 Desember 2026 batal dilewati. Belum dibayar, Rp 485.000. Saldo tetap.';

describe('"Lewati periode ini"', () => {
  it('comes below "Ubah tagihan"', async () => {
    const app = await createApp(electricity);
    await app.open();
    await screen.findByText('! Terlambat 2 hari');

    const names = screen
      .getAllByText(/^(Sudah dibayar|Ubah tagihan|Lewati periode ini)$/)
      .map(({ props }) => props.children as string);
    expect(names).toEqual(['Sudah dibayar', 'Ubah tagihan', 'Lewati periode ini']);
  });

  it('skips "Listrik" without a record', async () => {
    const app = await createApp(electricity);
    await app.open();

    await press('Lewati periode ini');

    expect(await screen.findByLabelText('Jatuh tempo, 19 Jan 2027')).toBeOnTheScreen();
    expect(screen.queryByText(/Terlambat/)).toBeNull();
    expect(screen.getByLabelText(SKIPPED_ROW)).toBeOnTheScreen();
    expect(screen.getByText('Dilewati, tidak ada yang dicatat')).toBeOnTheScreen();
    expect(await app.records()).toHaveLength(0);
  });

  it('is not there when a part is paid', async () => {
    const app = await createApp(electricity);
    await app.pay('2026-12', 100_000);
    await app.open();

    expect(await screen.findByText('Riwayat pembayaran')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Lewati periode ini' })).toBeNull();
  });

  it('is not there for an installment', async () => {
    const app = await createApp({ ...electricity, payments: 12 });
    await app.open();

    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Lewati periode ini' })).toBeNull();
  });

  it('takes the limit of the skipped date away', async () => {
    const app = await createApp(electricity);
    expect(await app.limit('2026-12-01')).toBe(485_000);
    await app.open();

    await press('Lewati periode ini');

    expect(await screen.findByLabelText(SKIPPED_ROW)).toBeOnTheScreen();
    expect(await app.limit('2026-12-01')).toBe(0);
  });
});

describe('"Batal lewati"', () => {
  async function createSkipped() {
    const app = await createApp(electricity);
    await app.skip('2026-12');
    return app;
  }

  it('makes the date late again and tells the result', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    const app = await createSkipped();
    await app.open();

    await press(TAKE_BACK);

    expect(await screen.findByLabelText(RESTORED)).toBeOnTheScreen();
    expect(screen.getByText('Listrik 19 Des batal dilewati')).toBeOnTheScreen();
    expect(screen.getByText('Belum dibayar. Saldo tetap.')).toBeOnTheScreen();
    expect(screen.getByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect(screen.queryByLabelText(SKIPPED_ROW)).toBeNull();
    expect(await app.records()).toHaveLength(0);
    expect(await app.limit('2026-12-01')).toBe(485_000);
    await fireEvent(screen.getByLabelText(RESTORED), 'layout');
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');

    await press('Tutup');

    await waitFor(() => expect(screen.queryByLabelText(RESTORED)).toBeNull());
  });

  it('lets the user pay the date after that', async () => {
    const app = await createSkipped();
    await app.open();
    await press(TAKE_BACK);
    await screen.findByLabelText(RESTORED);

    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Tunai');
    await press('Catat pembayaran');

    expect(await screen.findByText('Lunas · dibayar 21 Des')).toBeOnTheScreen();
    expect(screen.queryByLabelText(RESTORED)).toBeNull();
    expect(await app.records()).toHaveLength(1);
    expect((await app.dues()).find(({ isPaid }) => !isPaid)?.date).toBe('2027-01-19');
  });

  it('keeps a later date paid', async () => {
    const app = await createSkipped();
    await app.pay('2027-01', 485_000);
    await app.open('2027-01');

    await press(TAKE_BACK);

    expect(await screen.findByLabelText(RESTORED)).toBeOnTheScreen();
    expect(screen.getByText('! Terlambat 2 hari')).toBeOnTheScreen();
    expect((await app.dueOf('2027-01'))?.isPaid).toBe(true);
    expect((await app.dueOf('2026-12'))?.isPaid).toBe(false);
  });

  it('takes the skip back one time after two fast taps', async () => {
    const app = await createSkipped();
    await app.open();
    await screen.findByLabelText(TAKE_BACK);

    await pressTogether(TAKE_BACK, TAKE_BACK);

    expect(await screen.findByLabelText(RESTORED)).toBeOnTheScreen();
    expect(screen.getAllByText('! Terlambat 2 hari')).toHaveLength(1);
    expect(await app.rows('SELECT * FROM bill_dues')).toHaveLength(1);
  });

  it('is not there for a date after the stop', async () => {
    const app = await createApp(electricity, { startDay: 25 });
    await app.skip('2027-01');
    await app.stop();
    await app.open();

    expect(
      await screen.findByLabelText('19 Januari 2027, dilewati, tidak ada yang dicatat'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Batal lewati')).toBeNull();
  });
});

describe('the scope of a change', () => {
  it('changes only this period', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();

    await typeAmount('3', '7', '5', '000');
    await press('Lanjut');
    expect(await screen.findByText('Terapkan perubahan ke mana?')).toBeOnTheScreen();
    expect(screen.getByLabelText('Internet, 25 Des · Periode ini')).toBeOnTheScreen();
    await press('Periode ini saja');

    await expectPath(/^\/bills\/internet$/);
    expect(await screen.findAllByText('Rp 375.000')).not.toHaveLength(0);
    expect(await amountAndDate(app.dues)).toEqual(
      expect.arrayContaining([
        ['2026-12-25', rupiah(375_000).amount],
        ['2027-01-25', rupiah(350_000).amount],
      ]),
    );
  });

  it('changes this period and later, not the history', async () => {
    const app = await createApp(internet, { addedOn: '2026-11-01' });
    await app.pay('2026-11', 350_000, '2026-11-25');
    await app.open();
    await openChange();

    await typeAmount('3', '7', '5', '000');
    await press('Lanjut');
    expect(await screen.findByText('Riwayat pembayaran tidak berubah.')).toBeOnTheScreen();
    await press('Ini dan seterusnya');

    await expectPath(/^\/bills\/internet$/);
    expect(await screen.findByLabelText('25 Nov, 25 Nov · Tunai, Rp 350.000')).toBeOnTheScreen();
    expect((await app.dueOf('2026-12'))?.amount).toEqual(rupiah(375_000));
    expect((await app.dueOf('2027-01'))?.amount).toEqual(rupiah(375_000));
  });

  it('moves only the date of this period', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();

    await selectDay(28);
    await press('Lanjut');
    await press('Periode ini saja');

    expect(await screen.findByLabelText('Jatuh tempo, 28 Des 2026')).toBeOnTheScreen();
    expect((await app.dueOf('2027-01'))?.date).toBe('2027-01-25');
  });

  it('Open the change of a moved date: shows 28 December until a different schedule', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();
    await selectDay(28);
    await press('Lanjut');
    await press('Periode ini saja');
    await expectPath(/^\/bills\/internet$/);
    await screen.findByLabelText('Jatuh tempo, 28 Des 2026');

    await openChange();

    expect(screen.getByLabelText('Jadwal · berikutnya 28 Des, Tanggal 25')).toBeOnTheScreen();
    await selectDay(27);
    expect(screen.getByLabelText('Jadwal · berikutnya 27 Des, Tanggal 27')).toBeOnTheScreen();
  });

  it('shows the moved date of a bill that is due at the end of a month', async () => {
    const app = await createApp({ ...internet, schedule: { kind: 'monthly', day: 31 } });
    await changeBillDue(
      app.data,
      {
        billId: 'internet',
        key: '2026-12',
        name: 'Internet',
        amount: rupiah(350_000),
        budget: { type: 'existing', categoryId: 'internet-category' },
        addsToLimit: false,
        reminder: 1,
        date: parseLocalDate('2026-12-28'),
      },
      builtInIcons,
    );
    await app.open();
    await openChange();

    expect(screen.getByLabelText('Jadwal · berikutnya 28 Des, Tanggal 31')).toBeOnTheScreen();
  });

  it('Move the date back: day 25 after a move to 28 gives day 25 again', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();
    await selectDay(28);
    await press('Lanjut');
    await press('Periode ini saja');
    await expectPath(/^\/bills\/internet$/);
    expect(await screen.findByLabelText(/^Setelah itu, Kembali ke tanggal 25/)).toBeOnTheScreen();

    await openChange();
    await selectDay(25);
    await press('Lanjut');
    await press('Periode ini saja');

    await expectPath(/^\/bills\/internet$/);
    expect(await screen.findByLabelText('Jatuh tempo, 25 Des 2026')).toBeOnTheScreen();
    expect((await app.dueOf('2026-12'))?.date).toBe('2026-12-25');
    expect((await app.dueOf('2027-01'))?.date).toBe('2027-01-25');
    expect(screen.queryByText('Kembali ke tanggal 25')).toBeNull();
  });

  it('A change that cannot be for one period: "Tahunan" offers only this period and later', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();

    await press(/^Jadwal/);
    await choose(/^Tahunan/);
    await press(/^Pakai /);
    await press('Lanjut');

    expect(await screen.findByRole('button', { name: 'Ini dan seterusnya' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Periode ini saja' })).toBeNull();
  });

  it('changes nothing when the panel closes', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();
    await typeAmount('3', '7', '5', '000');
    await press('Lanjut');

    await press('Tutup');

    await waitFor(() => expect(screen.queryByText('Terapkan perubahan ke mana?')).toBeNull());
    expect((await app.dueOf('2026-12'))?.amount).toEqual(rupiah(350_000));
  });

  it('writes one change after two fast taps', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();
    await typeAmount('3', '7', '5', '000');
    await press('Lanjut');
    await screen.findByText('Terapkan perubahan ke mana?');

    await pressTogether('Periode ini saja', 'Periode ini saja');

    await expectPath(/^\/bills\/internet$/);
    expect(await app.rows('SELECT * FROM bill_dues')).toHaveLength(1);
  });

  it('offers only this period and later for a new number of payments', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();

    await press(/^Jumlah pembayaran/);
    await enterText('Jumlah pembayaran', '6');
    await press('Simpan');
    await press('Lanjut');

    expect(await screen.findByRole('button', { name: 'Ini dan seterusnya' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Periode ini saja' })).toBeNull();
  });

  it('shows what is missing before the question', async () => {
    const app = await createApp(internet);
    await app.open();
    await openChange();
    expect(screen.getByLabelText('Jadwal · berikutnya 25 Des, Tanggal 25')).toBeOnTheScreen();

    await enterText('Nama', '');
    await press('Lanjut');

    expect(await screen.findByText('Isi nama tagihannya.')).toBeOnTheScreen();
    expect(screen.queryByText('Terapkan perubahan ke mana?')).toBeNull();
  });

  it('keeps the last paid amount as the estimate of a changing bill', async () => {
    const app = await createApp({ ...internet, isChanging: true }, { addedOn: '2026-11-01' });
    await app.pay('2026-11', 400_000, '2026-11-25');
    await app.open();
    await openChange();

    await enterText('Nama', 'Internet rumah');
    await press('Lanjut');
    await press('Ini dan seterusnya');

    await expectPath(/^\/bills\/internet$/);
    const due = await app.dueOf('2026-12');
    expect(due).toMatchObject({ name: 'Internet rumah', isEstimate: true });
    expect(due?.amount).toEqual(rupiah(400_000));
  });

  it('saves a one-time bill without the question', async () => {
    const app = await createApp({
      ...electricity,
      schedule: { kind: 'once', date: parseLocalDate('2026-12-19') },
    });
    await app.open();
    await openChange();

    await typeAmount('5', '0', '0', '000');
    await press('Simpan');

    await expectPath(/^\/bills\/electricity$/);
    expect(screen.queryByText('Terapkan perubahan ke mana?')).toBeNull();
    expect((await app.dueOf('2026-12'))?.amount).toEqual(rupiah(500_000));
  });
});

describe('"Hentikan tagihan"', () => {
  async function stopOnPage() {
    await openChange();
    await press('Hentikan tagihan');
    expect(await screen.findByText('Hentikan Listrik?')).toBeOnTheScreen();
    expect(
      screen.getByText('Pos dan riwayat tetap ada. Batas tidak ditambah lagi mulai periode depan.'),
    ).toBeOnTheScreen();
  }

  it('keeps the late date and its limit, and stops the next ones', async () => {
    const app = await createApp(electricity, { startDay: 25 });
    await app.open();
    await stopOnPage();

    await press('Hentikan tagihan');

    await expectPath(/^\/bills\/electricity$/);
    expect(await screen.findByText('! Terlambat 2 hari')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('Ubah tagihan')).toBeNull());
    expect(await app.limit('2026-11-25')).toBe(485_000);
    expect(await app.limit('2026-12-25')).toBe(0);
    expect(await app.dueOf('2027-01')).toBeUndefined();
  });

  it('The budget and the history stay on "Kategori" and "Transaksi"', async () => {
    const app = await createApp(electricity, { addedOn: '2026-10-01' });
    await app.pay('2026-10', 485_000, '2026-12-05');
    await app.pay('2026-11', 485_000, '2026-12-12');
    await app.pay('2026-12', 485_000, '2026-12-19');
    await app.open('2027-01');
    await stopOnPage();
    await press('Hentikan tagihan');
    await expectPath(/^\/bills\/electricity$/);

    await act(async () => router.navigate('/categories'));
    expect(await screen.findByRole('button', { name: /^Listrik/ })).toBeOnTheScreen();

    await act(async () => router.navigate('/records'));
    expect(await screen.findAllByLabelText(/^Listrik, .*Rp\s485\.000/)).toHaveLength(3);
  });

  it('keeps the bill after "Kembali"', async () => {
    const app = await createApp(electricity);
    await app.open();
    await stopOnPage();

    await press('Kembali');

    await waitFor(() => expect(screen.queryByText('Hentikan Listrik?')).toBeNull());
    expect(await app.dueOf('2027-01')).toBeDefined();
  });
});
