import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import type { PropsWithChildren } from 'react';
import { PageStack } from '@/components/PageStack';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput } from '@/data/types';
import { completeIntroduction, skipIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { DataProvider } from '@/hooks/DataProvider';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { HomeScreen } from './HomeScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

const pages = {
  _layout: PageStack,
  index: HomeScreen,
  settings: () => null,
  'records/index': () => null,
  'records/new': () => null,
  'wallets/index': () => null,
  'later/[part]': () => null,
  'account/new': () => null,
};
const show = () => renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });
const press = async (role: 'button' | 'tab', name: string | RegExp) =>
  fireEvent.press(await screen.findByRole(role, { name }));
const labels = () =>
  screen
    .getAllByRole('button')
    .map(({ props }) => String(props.accessibilityLabel).replaceAll('\u00a0', ' '));

const openingDate = parseLocalDate('2026-12-01');
const yesterday = parseLocalDate('2026-12-20');
const coffee = (values: Partial<EntryInput> = {}) =>
  fixtures.expense({ name: 'Kopi', amount: rupiah(18_000), walletId: 'Tunai', ...values });
const lunch = (values: Partial<EntryInput> = {}) =>
  fixtures.expense({
    id: 'lunch',
    name: 'Makan siang',
    amount: rupiah(32_000),
    walletId: 'Tunai',
    ...values,
  });
const salary = () =>
  fixtures.income({ name: 'Gaji', amount: rupiah(5_000_000), walletId: 'Rekening Utama' });

async function save(...entries: EntryInput[]) {
  for (const [index, entry] of entries.entries()) {
    context.setNow(`2026-12-21T09:00:0${index}+07:00`);
    await saveRecord(context, entry);
  }
}

describe('Beranda without records', () => {
  const hint = 'Ketuk + untuk catatan pertama';
  const warning =
    'Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan.';

  it('UMUM-2, UMUM-3: shows the first wallet, one explanation and one hint', async () => {
    await completeIntroduction(context, {
      id: 'daily',
      name: 'Uang harian',
      type: 'cash',
      shownOpeningBalance: rupiah(500_000),
      openingDate: '2026-12-21',
    });
    await show();
    expect(await screen.findByLabelText('Uang harian, Tunai, Rp\u00a0500.000')).toBeOnTheScreen();
    expect(labels()[1]).toBe('Saldo pribadi Rp 500.000');
    expect(
      screen.getByLabelText('Belum ada catatan. Catatan pertamamu akan muncul di sini.'),
    ).toBeOnTheScreen();
    expect(screen.getByText(hint)).toBeOnTheScreen();
    expect(screen.queryByText(/Hari ini|Masuk|Keluar/)).toBeNull();
  });

  it('PRD 5.1: a user who completed the introduction gets no warning about data', async () => {
    await completeIntroduction(context, {
      id: 'daily',
      name: 'Uang harian',
      type: 'cash',
      shownOpeningBalance: rupiah(0),
      openingDate: '2026-12-21',
    });
    await show();
    await screen.findByText('Belum ada catatan');
    expect(screen.queryByText(warning)).toBeNull();
  });

  it('PRD 5.1: after "Lewati" the warning opens "Buat akun"', async () => {
    await skipIntroduction(context, { id: 'cash', name: 'Tunai' });
    await show();
    expect(await screen.findByLabelText('Tunai, Rp\u00a00')).toBeOnTheScreen();
    await press('button', warning);
    expect(screen).toHavePathname('/account/new');
    await testRouter.back();
    expect(await screen.findByText(warning)).toBeOnTheScreen();
  });

  it('UMUM-3: the hint and the warning go away after the first record', async () => {
    await skipIntroduction(context, { id: 'cash', name: 'Tunai' });
    await saveRecord(context, coffee({ walletId: 'cash' }));
    await show();
    expect(await screen.findByText('Kopi')).toBeOnTheScreen();
    expect(screen.queryByText(hint)).toBeNull();
    expect(screen.queryByText(warning)).toBeNull();
    expect(screen.queryByText('Belum ada catatan')).toBeNull();
  });

  it('PRD 3.1: shows the owed amount of a credit card, which is not personal money', async () => {
    await fixtures.addWallet('Kartu pribadi', 500_000, { type: 'credit_card' });
    await show();
    expect(
      await screen.findByLabelText('Kartu pribadi, Kartu kredit, Terutang Rp\u00a0500.000'),
    ).toBeOnTheScreen();
    expect(labels()[1]).toBe('Saldo pribadi Rp 0');
  });
});

describe('Beranda with records', () => {
  beforeEach(async () => {
    await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank', openingDate });
    await fixtures.addWallet('Tunai', 100_000, { openingDate });
  });

  it('UMUM-1, CAT-3, PRD 4.4: totals have no transfer and no adjustment', async () => {
    await save(
      salary(),
      coffee(),
      lunch(),
      fixtures.transfer({
        amount: rupiah(50_000),
        walletId: 'Rekening Utama',
        destinationWalletId: 'Tunai',
      }),
    );
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(100_000),
    });
    await show();
    await screen.findByText('Gaji');
    expect(labels()).toContain('Saldo pribadi Rp 6.050.000, Masuk Rp 5.000.000, Keluar Rp 50.000');
  });

  it('UMUM-1, AKSES-1: "Hari ini" has the total and the signs of Transaksi', async () => {
    await save(salary(), coffee(), lunch(), coffee({ id: 'old', name: 'Roti', date: yesterday }));
    await show();
    await screen.findByText('Kopi');
    expect(labels().slice(2, 6)).toEqual([
      'Hari ini, Keluar Rp 50.000',
      'Makan siang, Tunai, −Rp 32.000',
      'Kopi, Tunai, −Rp 18.000',
      'Gaji, Rekening Utama, +Rp 5.000.000',
    ]);
    expect(screen.queryByText('Roti')).toBeNull();
  });

  it('UMUM-3: a day without records keeps "Hari ini" and explains the next step', async () => {
    await save(coffee({ date: yesterday }));
    await show();
    expect(
      await screen.findByLabelText('Belum ada catatan hari ini. Ketuk + untuk mencatat.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Ketuk + untuk catatan pertama')).toBeNull();
    await press('button', 'Hari ini');
    expect(screen).toHavePathname('/records');
  });

  it('UMUM-1: a new month starts at Rp 0 while Beranda is open', async () => {
    context.setNow('2026-12-31T23:59:59+07:00');
    await saveRecord(context, coffee({ date: parseLocalDate('2026-12-31') }));
    await show();
    await screen.findByText('Kopi');
    expect(labels()).toContain('Saldo pribadi Rp 1.082.000, Masuk Rp 0, Keluar Rp 18.000');
    context.setNow('2027-01-01T00:00:01+07:00');
    await act(() => jest.advanceTimersByTimeAsync(1_000));
    expect(await screen.findByText('Belum ada catatan hari ini')).toBeOnTheScreen();
    expect(labels()).toContain('Saldo pribadi Rp 1.082.000, Masuk Rp 0, Keluar Rp 0');
  });

  it('UMUM-1: a purchase with a credit card changes "Keluar" and not "Saldo pribadi"', async () => {
    await fixtures.addWallet('Kartu pribadi', 500_000, { type: 'credit_card', openingDate });
    await save(coffee({ amount: rupiah(100_000), walletId: 'Kartu pribadi' }));
    await show();
    await screen.findByText('Kopi');
    expect(labels()).toContain('Saldo pribadi Rp 1.100.000, Masuk Rp 0, Keluar Rp 100.000');
  });

  it.each([
    ['button', 'Catat transaksi', '/records/new'],
    ['button', /^Saldo pribadi/, '/wallets'],
    ['button', /^Hari ini/, '/records'],
    ['button', /^Kopi/, '/records'],
    ['button', 'Pengaturan', '/settings'],
    ['tab', 'Anggaran', '/later/budget'],
    ['tab', 'Tagihan', '/later/bills'],
    ['tab', 'Laporan', '/later/reports'],
  ] as const)('UMUM-7: the %s %s opens %s', async (role, name, path) => {
    await save(coffee());
    await show();
    await screen.findByText('Kopi');
    await press(role, name);
    expect(screen).toHavePathname(path);
    await testRouter.back();
    expect(screen).toHavePathname('/');
  });

  it('UMUM-7, UMUM-3: marks "Beranda" and shows no part of a later stage', async () => {
    await save(coffee());
    await show();
    await screen.findByText('Kopi');
    expect(screen.getByRole('tab', { name: 'Beranda' })).toBeSelected();
    await press('tab', 'Beranda');
    expect(screen).toHavePathname('/');
    expect(screen.queryByText(/Perlu ditindak|Akan datang|Minggu ini/)).toBeNull();
  });

  it('PRD 5.1: only a test version says that the data has no encryption', async () => {
    const notice = 'Versi uji. Data belum dienkripsi, jadi jangan isi data keuangan asli.';
    await save(coffee());
    const { unmount } = await show();
    await screen.findByText('Hari ini');
    expect(screen.queryByText(notice)).toBeNull();
    await unmount();
    const Wrapper = createWrapper(context);
    await renderRouter(pages, {
      initialUrl: '/',
      wrapper: ({ children }: PropsWithChildren) => (
        <Wrapper>
          <DataProvider context={context} isEncrypted={false}>
            {children}
          </DataProvider>
        </Wrapper>
      ),
    });
    expect(await screen.findByText(notice)).toBeOnTheScreen();
  });
});
