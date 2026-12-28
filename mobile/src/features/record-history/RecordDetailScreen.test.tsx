import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { ActivatedWallets } from '@/components/ActivatedWallets';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveAdjustment } from '@/data/records/adjustment';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput } from '@/data/types';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { RecordDetailScreen } from './RecordDetailScreen';
import { RecordsScreen } from './RecordsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 1_450_000);
  await fixtures.addWallet('Rekening Utama', 24_800_000, { type: 'bank' });
});

const pages = {
  _layout: PageStack,
  'records/index': RecordsScreen,
  'records/[id]/index': RecordDetailScreen,
  'records/[id]/edit': () => null,
  'wallets/[id]/adjust': () => null,
  trash: ActivatedWallets,
};
const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const openList = () =>
  renderRouter(pages, { initialUrl: '/records', wrapper: createWrapper(context) });

async function open(row: RegExp, ...entries: EntryInput[]) {
  for (const entry of entries) await saveRecord(context, entry);
  await openList();
  await press(row);
  await screen.findByText('Detail transaksi');
}
const expectTexts = (...texts: string[]) => {
  for (const text of texts) {
    expect(screen.getByText(text.replaceAll('Rp ', 'Rp\u00a0'))).toBeOnTheScreen();
  }
};

describe('the detail of an expense or an income', () => {
  it('PRD 2.1: an expense shows all its values', async () => {
    await open(/^Kopi/, fixtures.expense({ walletId: 'Tunai' }));
    expect(screen).toHavePathname('/records/coffee');
    await screen.findByText('Pengeluaran');
    expectTexts('−Rp 18.000', 'Kopi', 'Senin, 21 Des 2026', 'Tunai', 'Makan & Minum');
    expect(screen.getByLabelText('Tanggal, Senin, 21 Des 2026')).toBeOnTheScreen();
    await press('Ubah transaksi');
    expect(screen).toHavePathname('/records/coffee/edit');
  });

  it('PRD 2.1: an income shows all its values', async () => {
    await open(/^Gaji/, fixtures.income({ walletId: 'Rekening Utama', amount: rupiah(5_000_000) }));
    await screen.findByText('Pemasukan');
    expectTexts('+Rp 5.000.000', 'Senin, 21 Des 2026', 'Rekening Utama');
    expect(screen.getByLabelText('Kategori, Gaji')).toBeOnTheScreen();
  });

  it('PRD 2.1: a record that does not exist shows a calm page', async () => {
    await openList();
    await testRouter.push('/records/unknown');
    expect(await screen.findByText('Catatan tidak ditemukan')).toBeOnTheScreen();
    expect(screen.queryByText('Ubah transaksi')).toBeNull();
    await press('Lihat transaksi');
    expect(screen).toHavePathname('/records');
  });
});

describe('the detail of a transfer', () => {
  const withFee = () =>
    fixtures.transfer({
      walletId: 'Rekening Utama',
      destinationWalletId: 'Tunai',
      fee: rupiah(2_500),
    });

  it('CAT-4: shows the two wallets and the fee', async () => {
    await open(/^Tarik tunai/, withFee());
    await screen.findByText('Transfer');
    expectTexts(
      'Rp 50.000',
      'Tarik tunai',
      'Total berkurang Rp 52.500 dari Rekening Utama. Hanya biayanya yang dihitung sebagai pengeluaran.',
    );
    for (const value of ['Dari, Rekening Utama', 'Ke, Tunai', 'Biaya transfer, Rp\u00a02.500']) {
      expect(screen.getByLabelText(value)).toBeOnTheScreen();
    }
  });

  it('CAT-4: a tap on the fee in the list opens the transfer', async () => {
    await open(/^Biaya transfer/, withFee());
    expect(screen).toHavePathname('/records/transfer');
    expect(await screen.findByText('Tarik tunai')).toBeOnTheScreen();
  });

  it('CAT-4: the address of a fee opens its transfer', async () => {
    await saveRecord(context, withFee());
    const { id } = (await context.database.first<{ id: string }>(
      'SELECT id FROM records WHERE transfer_id IS NOT NULL',
    )) ?? { id: '' };
    await openList();
    await testRouter.push(`/records/${id}`);
    expect(await screen.findByText('Tarik tunai')).toBeOnTheScreen();
    expect(screen).toHavePathname('/records/transfer');
  });

  it('CAT-4: shows no row for the fee when there is no fee', async () => {
    await open(/^Tarik tunai/, { ...withFee(), fee: null });
    expect(
      await screen.findByText('Tidak dihitung sebagai pemasukan atau pengeluaran.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Biaya transfer')).toBeNull();
  });
});

describe('the detail of a split expense', () => {
  it('R-4.1: shows each category with its amount', async () => {
    const parts = [
      { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
      { categoryId: fixtures.category('shopping'), amount: rupiah(30_000) },
    ];
    await open(
      /^Belanja/,
      fixtures.expense({ walletId: 'Tunai', name: 'Belanja', amount: rupiah(100_000), parts }),
    );
    await screen.findByText('Pengeluaran, dibagi 2 kategori');
    expectTexts('−Rp 100.000');
    expect(screen.getByLabelText('Makan & Minum, Rp\u00a070.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Belanja Harian, Rp\u00a030.000')).toBeOnTheScreen();
  });
});

describe('the detail of an adjustment', () => {
  const adjust = (walletId: string, whole: number) =>
    saveAdjustment(context, { id: 'adjustment', walletId, shownRealBalance: rupiah(whole) });

  it('PRD 4.4: shows the two balances and can only be repeated', async () => {
    await adjust('Tunai', 1_440_000);
    await open(/^Penyesuaian saldo/);
    await screen.findByText('Saldo turun');
    expectTexts('−Rp 10.000', 'Tidak dihitung sebagai pemasukan atau pengeluaran.');
    expect(screen.getByLabelText('Saldo tercatat, Rp\u00a01.450.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Saldo sebenarnya, Rp\u00a01.440.000')).toBeOnTheScreen();
    expect(screen.queryByText('Ubah transaksi')).toBeNull();
    await press('Sesuaikan saldo lagi');
    expect(screen).toHavePathname('/wallets/Tunai/adjust');
  });

  it('PRD 4.4: a higher debt of a credit card has the words for a debt', async () => {
    await fixtures.addWallet('Kartu', 200_000, { type: 'credit_card' });
    await adjust('Kartu', 250_000);
    await open(/^Penyesuaian saldo.*−Rp\s50\.000/);
    await screen.findByText('Utang naik');
    expectTexts('Rp 50.000');
    expect(screen.getByLabelText('Saldo terutang tercatat, Rp\u00a0200.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Saldo terutang sebenarnya, Rp\u00a0250.000')).toBeOnTheScreen();
  });

  it('PRD 4.4, decision 100: a lower debt has no sign in the detail', async () => {
    await fixtures.addWallet('Kartu', 200_000, { type: 'credit_card' });
    await adjust('Kartu', 170_000);
    await open(/^Penyesuaian saldo/);
    await screen.findByText('Utang turun');
    expectTexts('Rp 30.000');
  });

  it('CAT-10, decision 99: an overpaid card has the words for an overpayment', async () => {
    await fixtures.addWallet('Kartu', -50_000, { type: 'credit_card' });
    await adjust('Kartu', 20_000);
    await open(/^Penyesuaian saldo/);
    expect(await screen.findByLabelText('Lebih bayar tercatat, Rp\u00a050.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Saldo terutang sebenarnya, Rp\u00a020.000')).toBeOnTheScreen();
  });
});

describe('the deletion of a record', () => {
  const ask = () => press('Hapus transaksi');
  const expectTrash = () => waitFor(() => expect(screen).toHavePathname('/trash'));
  const coffee = () => fixtures.expense({ walletId: 'Tunai' });
  const adjust = (whole: number) =>
    saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(whole),
    });

  it('AKSES-6: asks first, and "Batal" changes nothing', async () => {
    await open(/^Kopi/, coffee());
    await ask();
    await screen.findByText('Hapus Kopi?');
    expectTexts('Rp 18.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari.');
    await press('Batal');
    await waitFor(() => expect(screen.queryByText('Hapus Kopi?')).toBeNull());
    expect(screen.getByText('Kopi')).toBeOnTheScreen();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(1_432_000));
  });

  it('CAT-6: "Hapus" puts the money back and opens the trash', async () => {
    await open(/^Kopi/, coffee());
    await ask();
    await press('Hapus');
    await expectTrash();
    expect(screen.queryByText('Catatan tidak ditemukan')).toBeNull();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(1_450_000));
    await act(async () => testRouter.back());
    expect(screen).toHavePathname('/records');
    expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen();
  });

  it('CAT-6: an income is taken from the balance', async () => {
    await open(/^Gaji/, fixtures.income({ walletId: 'Rekening Utama', amount: rupiah(5_000_000) }));
    await ask();
    await screen.findByText('Hapus Gaji?');
    expectTexts(
      'Rp 5.000.000 dikurangi dari saldo Rekening Utama. Bisa dipulihkan selama 30 hari.',
    );
  });

  it('CAT-6: a transfer tells its two wallets and its fee', async () => {
    const transfer = fixtures.transfer({
      walletId: 'Rekening Utama',
      destinationWalletId: 'Tunai',
      fee: rupiah(2_500),
    });
    await open(/^Tarik tunai/, transfer);
    await ask();
    await screen.findByText('Hapus transfer Tarik tunai?');
    expectTexts(
      'Rp 50.000 kembali dari Tunai ke Rekening Utama, dan biaya Rp 2.500 ikut kembali. Bisa dipulihkan selama 30 hari.',
    );
    await press('Hapus');
    await expectTrash();
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(24_800_000));
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(1_450_000));
  });

  it('CAT-6: a transfer without a fee does not tell about a fee', async () => {
    await open(
      /^Tarik tunai/,
      fixtures.transfer({ walletId: 'Rekening Utama', destinationWalletId: 'Tunai' }),
    );
    await ask();
    await screen.findByText('Hapus transfer Tarik tunai?');
    expectTexts('Rp 50.000 kembali dari Tunai ke Rekening Utama. Bisa dipulihkan selama 30 hari.');
  });

  it.each([
    [1_440_000, 'Rp 10.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari.'],
    [1_460_000, 'Rp 10.000 dikurangi dari saldo Tunai. Bisa dipulihkan selama 30 hari.'],
  ])('CAT-6: an adjustment to %d has the correct direction', async (whole, effect) => {
    await adjust(whole);
    await open(/^Penyesuaian saldo/);
    await ask();
    await screen.findByText('Hapus penyesuaian saldo?');
    expectTexts(effect);
  });

  it('PRD 4.2: tells that a wallet of the archive is active again', async () => {
    await fixtures.addWallet('Uang harian', 18_000);
    await saveRecord(context, fixtures.expense({ walletId: 'Uang harian' }));
    await archiveWallet(context, 'Uang harian');
    await open(/^Kopi/);
    await ask();
    await press('Hapus');
    await expectTrash();
    expect(await screen.findByText('Uang harian aktif lagi')).toBeOnTheScreen();
    expectTexts('Saldonya sekarang Rp 18.000.');
    await press('Tutup');
    await waitFor(() => expect(screen.queryByText('Uang harian aktif lagi')).toBeNull());
  });

  it('CAT-2: a deletion that fails changes nothing and can be sent again', async () => {
    await open(/^Kopi/, coffee());
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await ask();
    await press('Hapus');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(1_432_000));
    await press('Coba lagi');
    await expectTrash();
  });
});
