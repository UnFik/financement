import { act, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { getRecord } from '@/data/records/recordRepository';
import { getPeriodTotals } from '@/data/records/recordTotals';
import { deleteRecord } from '@/data/records/trash';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { routineRecordId } from '@/data/routines/ids';
import {
  listRoutines,
  saveRoutine,
  skipRoutinePeriod,
  stopRoutine,
  type NewRoutine,
} from '@/data/routines/routines';
import { completeIntroduction } from '@/data/settings/introduction';
import { archiveWallet, changeWallet, createWallet } from '@/data/wallets/walletRepository';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { watchAppState } from '@/test/accountStart';
import { createBudgetFixtures } from '@/test/budgetFixtures';
import { pressTogether } from '@/test/pressTogether';
import { resetWindow, setWindow } from '@/test/setWindow';
import {
  choose,
  enterText,
  expectPath,
  press,
  pressKeys,
  refreshApp,
  startApp,
} from '@/test/startApp';

const at = (date: string) => `${date}T09:00:00+07:00`;

const opening = {
  id: 'main',
  name: 'Rekening Utama',
  type: 'bank',
  shownOpeningBalance: rupiah(1_000_000),
  openingDate: parseLocalDate('2026-09-01'),
} as const;

async function createApp(today = '2026-12-21', addedOn?: string) {
  const fixtures = await createBudgetFixtures();
  const { data, category } = fixtures;
  await completeIntroduction(data, opening);
  const salary: NewRoutine = {
    id: 'salary',
    type: 'income',
    name: 'Gaji',
    amount: rupiah(5_000_000),
    day: 25,
    categoryId: category('salary'),
    walletId: 'main',
    toWalletId: null,
  };
  if (addedOn) {
    data.setNow(at(addedOn));
    await saveRoutine(data, salary);
  }
  data.setNow(at(today));

  const addSavings = () =>
    createWallet(data, {
      ...opening,
      id: 'savings',
      name: 'Tabungan',
      shownOpeningBalance: rupiah(0),
    });
  const confirm = (key: MonthKey) =>
    confirmRoutinePeriod(data, { routineId: 'salary', key, amount: rupiah(5_000_000) });
  const skip = (key: MonthKey) => skipRoutinePeriod(data, { routineId: 'salary', key });
  const record = (key: MonthKey) => getRecord(data, routineRecordId('salary', key));
  const recordCount = async () =>
    (await listRoutines(data)).flatMap(({ recordedKeys }) => recordedKeys).length;
  const open = (url = '/routines') => startApp(data, url);
  return { ...fixtures, salary, addSavings, confirm, skip, record, recordCount, open };
}

const later = async (
  app: { data: { setNow: (time: string) => void } },
  date: string,
  appState: ReturnType<typeof watchAppState>,
) => {
  app.data.setNow(at(date));
  await appState.open();
  await act(async () => {
    await refreshApp();
  });
};

const shown = (text: string | RegExp) => screen.findByText(text);
const total = (amount: string, status: string) =>
  screen.findByLabelText(`Belum masuk saldo, ${amount}, ${status}`);
const row = (label: string) => screen.queryByRole('button', { name: label });

async function typeAmount(digits: string) {
  await press(/^Nominal, /);
  for (let step = 0; step < 9; step += 1) await press('Hapus angka');
  await pressKeys(...digits);
  await press('Simpan');
}

beforeEach(() => setWindow({ fontScale: 2 }));
afterEach(resetWindow);

describe('a new schedule', () => {
  it('saves a salary and shows the next date without a change of a balance', async () => {
    const app = await createApp();
    await app.open();

    expect(await shown('Belum ada jadwal')).toBeOnTheScreen();
    expect(screen.getByText('Mulai dari pemasukan rutin.')).toBeOnTheScreen();
    await press('Atur jadwal');
    await expectPath(/\/routines\/new$/);
    await typeAmount('5000000');
    await press(/^Kategori, /);
    await choose(/^Gaji/);
    await enterText('Nama', 'Gaji');
    await press(/^Jadwal, /);
    await choose('Tanggal 25');
    await press('Pakai tanggal 25');
    expect(screen.getByLabelText(/^Berikutnya: 25 Des\./)).toBeOnTheScreen();
    expect(await screen.findByLabelText('Dompet, Rekening Utama')).toBeOnTheScreen();
    await pressTogether('Simpan jadwal', 'Simpan jadwal');

    expect(
      await screen.findByRole('button', { name: 'Gaji, 25 Des, 4 hari lagi, Rp 5.000.000' }),
    ).toBeOnTheScreen();
    expect(await total('Rp 0', 'Tidak ada yang menunggu')).toBeOnTheScreen();
    expect(await listRoutines(app.data)).toHaveLength(1);
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
  });

  it('saves a regular transfer with two wallets', async () => {
    const app = await createApp();
    await app.addSavings();
    await app.open('/routines/new');

    await press(/^Jenis, /);
    await choose(/^Transfer/);
    await typeAmount('500000');
    await press(/^Dari dompet, /);
    await choose(/^Rekening Utama/);
    await press(/^Ke dompet, /);
    await choose(/^Tabungan/);
    await enterText('Nama', 'Menabung');
    await press(/^Jadwal, /);
    await choose('Tanggal 26');
    await press('Pakai tanggal 26');
    await press('Simpan jadwal');

    expect(
      await screen.findByRole('button', { name: 'Menabung, 26 Des, 5 hari lagi, Rp 500.000' }),
    ).toBeOnTheScreen();
    const [routine] = await listRoutines(app.data);
    expect(routine!.values.terms[0]).toMatchObject({ wallet_id: 'main', to_wallet_id: 'savings' });
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
    expect(await app.balanceOf('savings')).toEqual(rupiah(0));
  });

  it('tells what is wrong next to each field and saves nothing', async () => {
    const app = await createApp();
    await app.open('/routines/new');

    await press('Simpan jadwal');

    expect(await shown('Isi nominal di atas nol')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Kategori: /)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Nama: /)).toBeOnTheScreen();
    expect(await listRoutines(app.data)).toHaveLength(0);
  });
});

describe('a confirmation', () => {
  it('shows the salary that waits and keeps the balance', async () => {
    const app = await createApp('2026-12-25', '2026-12-01');
    await app.open();

    expect(await total('Rp 5.000.000', '1 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(row('Gaji, 25 Des, Rp 5.000.000')).toBeOnTheScreen();
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
  });

  it('makes one income after two fast taps', async () => {
    const app = await createApp('2026-12-25', '2026-12-01');
    await app.open();

    await press('Konfirmasi 25 Des');
    expect(await shown('Konfirmasi Gaji 25 Des?')).toBeOnTheScreen();
    expect(screen.getByText('Perubahan nominal hanya untuk periode ini.')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Ke dompet, Rekening Utama')).toBeOnTheScreen();
    await pressTogether('Konfirmasi', 'Konfirmasi');

    expect(await shown('Gaji 25 Des dicatat')).toBeOnTheScreen();
    expect(screen.getByText('Rp 5.000.000 masuk saldo.')).toBeOnTheScreen();
    expect(await total('Rp 0', 'Tidak ada yang menunggu')).toBeOnTheScreen();
    expect(await app.balanceOf('main')).toEqual(rupiah(6_000_000));
    expect(await app.record('2026-12')).toMatchObject({
      kind: 'income',
      amount: rupiah(5_000_000),
      date: '2026-12-25',
    });
    expect(await app.recordCount()).toBe(1);
  });

  it('moves a transfer between two wallets and keeps the totals', async () => {
    const app = await createApp('2026-12-01');
    await app.addSavings();
    await saveRoutine(app.data, {
      ...app.salary,
      type: 'transfer',
      name: 'Menabung',
      amount: rupiah(500_000),
      categoryId: null,
      toWalletId: 'savings',
    });
    app.data.setNow(at('2026-12-25'));
    const totals = () =>
      getPeriodTotals(app.data, {
        start: parseLocalDate('2026-12-01'),
        end: parseLocalDate('2026-12-31'),
      });
    const before = await totals();
    await app.open();

    await press('Konfirmasi 25 Des');
    expect(await screen.findByLabelText('Dari dompet, Rekening Utama')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Ke dompet, Tabungan')).toBeOnTheScreen();
    await press('Konfirmasi');

    expect(await shown('Rp 500.000 pindah ke Tabungan.')).toBeOnTheScreen();
    expect(await app.balanceOf('main')).toEqual(rupiah(500_000));
    expect(await app.balanceOf('savings')).toEqual(rupiah(500_000));
    expect(await totals()).toEqual(before);
  });

  it('waits again after a deletion of the record', async () => {
    const app = await createApp('2026-12-25', '2026-12-01');
    await app.confirm('2026-12');
    await app.open();
    expect(await total('Rp 0', 'Tidak ada yang menunggu')).toBeOnTheScreen();

    await deleteRecord(app.data, routineRecordId('salary', '2026-12'));
    await act(async () => {
      await refreshApp();
    });
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
    await press('Konfirmasi 25 Des');
    await press('Konfirmasi');

    expect(await shown('Gaji 25 Des dicatat')).toBeOnTheScreen();
    expect(await app.balanceOf('main')).toEqual(rupiah(6_000_000));
    expect(await app.recordCount()).toBe(1);
  });

  it('uses a lower amount for this period only', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.open();

    await press('Konfirmasi 25 Okt');
    await press(/^Nominal, /);
    expect(await shown('Dari jadwal Rp 5.000.000.')).toBeOnTheScreen();
    await press('Tutup');
    await typeAmount('4750000');
    await press('Konfirmasi');

    expect(await shown('Rp 4.750.000 masuk saldo.')).toBeOnTheScreen();
    expect(await app.record('2026-10')).toMatchObject({
      amount: rupiah(4_750_000),
      date: '2026-10-25',
    });
    expect(await app.balanceOf('main')).toEqual(rupiah(5_750_000));
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
    expect(row('Gaji, 25 Des, 4 hari lagi, Rp 5.000.000')).toBeOnTheScreen();
  });

  it('changes nothing after "Batal"', async () => {
    const app = await createApp('2026-12-25', '2026-12-01');
    await app.open();

    await press('Konfirmasi 25 Des');
    await typeAmount('4750000');
    await press('Batal');

    await waitFor(() => expect(screen.queryByText('Konfirmasi Gaji 25 Des?')).toBeNull());
    expect(row('Gaji, 25 Des, Rp 5.000.000')).toBeOnTheScreen();
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
    await press('Konfirmasi 25 Des');
    expect(await screen.findByLabelText('Nominal, Rp 5.000.000')).toBeOnTheScreen();
  });

  it('makes no record for an amount of zero and tells why', async () => {
    const app = await createApp('2026-12-25', '2026-12-01');
    await app.open();

    await press('Konfirmasi 25 Des');
    await typeAmount('');
    await press('Konfirmasi');

    expect(await shown('Isi nominal yang diterima.')).toBeOnTheScreen();
    expect(await app.recordCount()).toBe(0);
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
  });

  it('opens "Dompet" for an archived wallet and still lets the user skip', async () => {
    const app = await createApp('2026-12-01');
    await app.addSavings();
    await saveRoutine(app.data, { ...app.salary, walletId: 'savings' });
    app.data.setNow(at('2026-12-25'));
    await archiveWallet(app.data, 'savings');
    await app.open();

    await press('Konfirmasi 25 Des');
    expect(await shown('Dompet ini diarsipkan. Aktifkan lagi dulu.')).toBeOnTheScreen();
    expect(row('Konfirmasi')).toBeNull();
    expect(screen.getByRole('button', { name: 'Lewati periode ini' })).toBeOnTheScreen();
    await press('Buka Dompet');

    await expectPath(/\/wallets$/);
    expect(await app.recordCount()).toBe(0);
  });

  it('asks about a date before the first balance of the wallet', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await changeWallet(app.data, { ...opening, openingDate: parseLocalDate('2026-11-01') });
    await app.open();

    await press('Konfirmasi 25 Okt');
    await press('Konfirmasi');
    await press(/25 Okt/);

    expect(await shown('Gaji 25 Okt dicatat')).toBeOnTheScreen();
    expect(await app.recordCount()).toBe(1);
  });
});

describe('a skip', () => {
  it('closes one period without a record', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.open();

    await press('Konfirmasi 25 Okt');
    await press('Lewati periode ini');

    expect(await shown('Gaji 25 Okt dilewati')).toBeOnTheScreen();
    expect(screen.getByText('Tidak ada catatan. Saldo tetap.')).toBeOnTheScreen();
    expect(await total('Rp 5.000.000', '1 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(row('Gaji, 25 Okt, Rp 5.000.000')).toBeNull();
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
    expect(await app.recordCount()).toBe(0);
  });

  it('does not bring a skipped period back when the next one comes', async () => {
    const app = await createApp('2026-11-25', '2026-11-01');
    await app.skip('2026-11');
    app.data.setNow(at('2026-12-25'));
    await app.open();

    expect(await total('Rp 5.000.000', '1 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(row('Gaji, 25 Des, Rp 5.000.000')).toBeOnTheScreen();
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeNull();
  });

  it('can be taken back, and the period can then be confirmed', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.skip('2026-10');
    await app.open();

    await press('Gaji, 25 Des, 4 hari lagi, Rp 5.000.000');
    expect(
      await screen.findByLabelText('25 Oktober 2026, dilewati, tidak ada yang dicatat'),
    ).toBeOnTheScreen();
    await pressTogether(
      'Batal lewati Gaji 25 Oktober 2026, Rp 5.000.000',
      'Batal lewati Gaji 25 Oktober 2026, Rp 5.000.000',
    );

    expect(
      await screen.findByLabelText(
        'Gaji 25 Oktober 2026 batal dilewati. Menunggu konfirmasi lagi, Rp 5.000.000. Saldo tetap.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Menunggu lagi. Saldo tetap.')).toBeOnTheScreen();
    expect(screen.queryByText('Periode yang dilewati')).toBeNull();
    expect(await app.balanceOf('main')).toEqual(rupiah(1_000_000));
    await press('Kembali');

    expect(await total('Rp 10.000.000', '2 periode menunggu konfirmasimu')).toBeOnTheScreen();
    await press('Konfirmasi 25 Okt');
    await press('Konfirmasi');

    expect(await shown('Gaji 25 Okt dicatat')).toBeOnTheScreen();
    expect(await app.recordCount()).toBe(1);
    expect(await app.record('2026-10')).toMatchObject({ amount: rupiah(5_000_000) });
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
  });
});

describe('a stop', () => {
  async function createWaiting() {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.confirm('2026-10');
    await app.open();
    await press('Gaji, 25 Des, 4 hari lagi, Rp 5.000.000');
    return app;
  }

  it('asks first, then makes no new period and keeps the waiting one', async () => {
    const appState = watchAppState();
    const app = await createWaiting();

    await press('Hentikan jadwal');
    expect(await shown('Hentikan Gaji?')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Tidak ada periode baru. 25 Nov tetap menunggu, dan catatan lama tetap ada.',
      ),
    ).toBeOnTheScreen();
    await press('Hentikan jadwal');

    expect(await shown('Jadwal Gaji dihentikan')).toBeOnTheScreen();
    expect(screen.getByText('25 Nov masih menunggu.')).toBeOnTheScreen();
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Berikutnya' })).toBeNull();
    expect(screen.getByRole('header', { name: 'Dihentikan' })).toBeOnTheScreen();
    expect(await app.record('2026-10')).not.toBeNull();

    await press('Gaji');
    await expectPath(/\/routines\/salary$/);
    await press('Kembali');
    await expectPath(/\/routines$/);
    expect(screen.queryByText('Jadwal Gaji dihentikan')).toBeNull();

    await later(app, '2026-12-25', appState);
    expect(await total('Rp 5.000.000', '1 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(row('Gaji, 25 Des, Rp 5.000.000')).toBeNull();
  });

  it('keeps the schedule after "Kembali"', async () => {
    const app = await createWaiting();

    await press('Hentikan jadwal');
    await press('Kembali');

    await waitFor(() => expect(screen.queryByText('Hentikan Gaji?')).toBeNull());
    const [routine] = await listRoutines(app.data);
    expect(routine!.values.stopped_on).toBeNull();
  });

  it('keeps the skipped periods of a stopped schedule', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.skip('2026-10');
    await stopRoutine(app.data, 'salary');
    await app.open();

    await press('Gaji');

    expect(await shown('Jadwal dihentikan')).toBeOnTheScreen();
    expect(screen.getByLabelText('Berikutnya, Tidak ada lagi')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jadwal, Dihentikan')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Dompet, Rekening Utama')).toBeOnTheScreen();
    await press('Batal lewati Gaji 25 Oktober 2026, Rp 5.000.000');
    expect(await shown('Gaji 25 Okt batal dilewati')).toBeOnTheScreen();
  });

  it('shows no group "Dihentikan" without a stopped schedule', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.open();

    expect(await screen.findByRole('header', { name: 'Berikutnya' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Dihentikan' })).toBeNull();
  });
});

describe('after a long time', () => {
  it('lets each period wait, the oldest first', async () => {
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.open();

    expect(await total('Rp 10.000.000', '2 periode menunggu konfirmasimu')).toBeOnTheScreen();
    const names = screen
      .getAllByRole('button', { name: /^Gaji, / })
      .map(({ props }) => String(props.accessibilityLabel).replace(/\s/g, ' '));
    expect(names).toEqual([
      'Gaji, 25 Okt, Rp 5.000.000',
      'Gaji, 25 Nov, Rp 5.000.000',
      'Gaji, 25 Des, 4 hari lagi, Rp 5.000.000',
    ]);
    await press('Konfirmasi 25 Okt');
    await press('Konfirmasi');

    expect(await total('Rp 5.000.000', '1 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(await app.record('2026-10')).toMatchObject({ date: '2026-10-25' });
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
  });

  it('uses the last day of a short month for day 31', async () => {
    const app = await createApp('2027-02-01');
    await saveRoutine(app.data, { ...app.salary, day: 31 });
    app.data.setNow(at('2027-04-01'));
    await app.open();

    expect(await total('Rp 10.000.000', '2 periode menunggu konfirmasimu')).toBeOnTheScreen();
    expect(row('Gaji, 28 Feb, Rp 5.000.000')).toBeOnTheScreen();
    expect(row('Gaji, 31 Mar, Rp 5.000.000')).toBeOnTheScreen();
  });
});

describe('a change of a schedule', () => {
  it('applies only to the periods that did not come', async () => {
    const appState = watchAppState();
    const app = await createApp('2026-12-21', '2026-10-01');
    await app.confirm('2026-10');
    await app.open();

    await press('Gaji, 25 Des, 4 hari lagi, Rp 5.000.000');
    await typeAmount('5500000');
    await press('Simpan jadwal');

    await expectPath(/\/routines$/);
    expect(
      await screen.findByRole('button', { name: 'Gaji, 25 Des, 4 hari lagi, Rp 5.500.000' }),
    ).toBeOnTheScreen();
    expect(row('Gaji, 25 Nov, Rp 5.000.000')).toBeOnTheScreen();
    expect(await app.record('2026-10')).toMatchObject({ amount: rupiah(5_000_000) });
    await later(app, '2026-12-25', appState);
    expect(
      await screen.findByRole('button', { name: 'Gaji, 25 Des, Rp 5.500.000' }),
    ).toBeOnTheScreen();
  });

  it('tells that a schedule is not there', async () => {
    const app = await createApp();
    await app.open('/routines');
    await act(async () => router.navigate('/routines/none'));

    expect(await shown('Jadwal ini tidak ada lagi.')).toBeOnTheScreen();
  });
});
