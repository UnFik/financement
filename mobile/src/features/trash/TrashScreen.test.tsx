import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { getPeriodTotals } from '@/data/records/recordTotals';
import { deleteRecord } from '@/data/records/trash';
import type { EntryInput } from '@/data/types';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { resetWindow, setWindow } from '@/test/setWindow';
import { TrashScreen } from './TrashScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
  await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank' });
});

const pages = {
  _layout: PageStack,
  trash: TrashScreen,
  'records/index': () => null,
};
const open = () => renderRouter(pages, { initialUrl: '/trash', wrapper: createWrapper(context) });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const december = periodOf(parseLocalDate('2026-12-21'), 1);
const setDay = (day: string) => context.setNow(`${day}T12:00:00+07:00`);

async function saveAndDelete(entry: EntryInput) {
  await saveRecord(context, entry);
  await deleteRecord(context, entry.id);
}
const coffee = (values: Partial<EntryInput> = {}) =>
  fixtures.expense({ walletId: 'Tunai', ...values });
const transfer = () =>
  fixtures.transfer({
    walletId: 'Rekening Utama',
    destinationWalletId: 'Tunai',
    fee: rupiah(2_500),
  });

describe('Tempat sampah', () => {
  it.each([Math.fround(1.3), 2])(
    'AKSES-3: keeps each amount of a transfer whole on its own line with text at %d times',
    async (fontScale) => {
      await setWindow({ width: 360, height: 640, fontScale });
      await saveAndDelete(transfer());
      await open();
      for (const line of ['Rp\u00a050.000', 'biaya Rp\u00a02.500']) {
        const text = await screen.findByText(line);
        expect(text).toHaveProp('numberOfLines', 1);
        expect(text).toHaveProp('adjustsFontSizeToFit', true);
      }
      expect(screen.getByLabelText(/Rp 50\.000 · biaya Rp 2\.500/)).toBeVisible();
      await resetWindow();
    },
  );

  it('TGL-1, decision 97: a deletion of a different year has the year', async () => {
    setDay('2026-12-31');
    await saveAndDelete(coffee({ id: 'parking', name: 'Parkir' }));
    setDay('2027-01-01');
    await saveAndDelete(coffee());
    setDay('2027-01-02');
    await open();
    expect(await screen.findByLabelText(/^Kopi, .* · 1 Jan, /)).toBeVisible();
    expect(screen.getByLabelText(/^Parkir, .* · 31 Des 2026, /)).toBeVisible();
  });

  it('CAT-6: shows the newest deletion first with the days that are left', async () => {
    const date = parseLocalDate('2026-12-10');
    for (const [day, id, name] of [
      ['2026-12-14', 'fuel', 'Bensin'],
      ['2026-12-18', 'parking', 'Parkir'],
      ['2026-12-21', 'coffee', 'Kopi'],
    ] as const) {
      setDay(day);
      await saveAndDelete(coffee({ id, name, date }));
    }
    await open();
    await screen.findByText('Kopi');
    expect(screen.getAllByText(/^Sisa/).map(({ props }) => props.children)).toEqual([
      'Sisa 30 hari',
      'Sisa 27 hari',
      'Sisa 23 hari',
    ]);
    expect(screen.getByLabelText('Parkir, −Rp\u00a018.000 · 18 Des, Sisa 27 hari')).toBeVisible();
    expect(
      screen.getByText(
        'Terhapus permanen setelah 30 hari. Memulihkan mengembalikan saldo dan anggaran.',
      ),
    ).toBeOnTheScreen();
  });

  it('CAT-6: the last day still has the button', async () => {
    await saveAndDelete(coffee());
    setDay('2027-01-19');
    await open();
    expect(await screen.findByText('Sisa 1 hari')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pulihkan Kopi' })).toBeOnTheScreen();
  });

  it('CAT-6: each type has its own row', async () => {
    const parts = [
      { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
      { categoryId: fixtures.category('shopping'), amount: rupiah(30_000) },
    ];
    await saveAndDelete(fixtures.income({ walletId: 'Rekening Utama', amount: rupiah(5_000_000) }));
    await saveAndDelete(transfer());
    await saveAndDelete({ ...transfer(), id: 'free', name: 'Isi saldo', fee: null });
    await saveAndDelete(coffee({ id: 'market', name: 'Belanja', amount: rupiah(100_000), parts }));
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(90_000),
    });
    await deleteRecord(context, 'adjustment');
    await open();
    for (const row of [
      'Gaji, +Rp 5.000.000 · 21 Des, Sisa 30 hari',
      'Tarik tunai, Rp 50.000 · biaya Rp 2.500, Sisa 30 hari',
      'Isi saldo, Rp 50.000 · 21 Des, Sisa 30 hari',
      'Belanja, −Rp 100.000 · 2 kategori, Sisa 30 hari',
      'Penyesuaian saldo, −Rp 10.000 · 21 Des, Sisa 30 hari',
    ]) {
      expect(await screen.findByLabelText(row.replaceAll('Rp ', 'Rp\u00a0'))).toBeOnTheScreen();
    }
    expect(screen.queryByText('Biaya transfer')).toBeNull();
  });

  it('CAT-6: a restore gives the same numbers and opens Transaksi', async () => {
    await saveRecord(context, transfer());
    const saved = await getRecord(context, 'transfer');
    await deleteRecord(context, 'transfer');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(100_000));
    await open();
    await press('Pulihkan Tarik tunai');
    await waitFor(() => expect(screen).toHavePathname('/records'));
    expect(await getRecord(context, 'transfer')).toEqual(saved);
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(947_500));
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(150_000));
    expect((await getPeriodTotals(context, december)).moneyOut).toEqual(rupiah(2_500));
  });

  it('CAT-8: two fast taps restore one time', async () => {
    await saveAndDelete(coffee());
    await open();
    await screen.findByText('Kopi');
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => (finish = resolve));
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write.call(context.database, work);
    });
    await press('Pulihkan Kopi');
    await press('Pulihkan Kopi');
    await act(async () => finish());
    await waitFor(() => expect(screen).toHavePathname('/records'));
    const changes = await context.database.all(
      "SELECT id FROM change_log WHERE entity = 'record' AND entity_id = 'coffee'",
    );
    expect(changes).toHaveLength(3);
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
  });

  it('PRD 4.2: gives the restored wallet of the archive to Transaksi', async () => {
    await fixtures.addWallet('Uang harian', 0);
    await saveAndDelete(fixtures.income({ walletId: 'Uang harian', name: 'Uang saku' }));
    await archiveWallet(context, 'Uang harian');
    await open();
    await press('Pulihkan Uang saku');
    await waitFor(() => expect(screen).toHavePathname('/records'));
    expect(screen).toHaveSearchParams({ activated: 'Uang harian' });
    expect(await fixtures.wallet('Uang harian')).toMatchObject({
      isArchived: false,
      balance: rupiah(50_000),
    });
  });

  it('CAT-2: a restore that fails keeps the record and can be sent again', async () => {
    await saveAndDelete(coffee());
    await open();
    await screen.findByText('Kopi');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Pulihkan Kopi');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(100_000));
    await press('Coba lagi');
    await waitFor(() => expect(screen).toHavePathname('/records'));
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
  });

  it('UMUM-3: an empty trash has one next step', async () => {
    await open();
    expect(await screen.findByText('Tidak ada yang dihapus')).toBeOnTheScreen();
    expect(screen.getByText('Transaksi yang dihapus akan muncul di sini.')).toBeOnTheScreen();
    expect(screen.queryByText(/^Terhapus permanen/)).toBeNull();
    await press('Lihat transaksi');
    expect(screen).toHavePathname('/records');
  });
});
