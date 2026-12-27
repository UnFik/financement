import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { BalanceScreen } from './BalanceScreen';
import { WalletDetailScreen } from './WalletDetailScreen';
import { WalletsScreen } from './WalletsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

const page = (text: string) =>
  function Page() {
    return <Text>{text}</Text>;
  };
const pages = {
  _layout: PageStack,
  'wallets/index': WalletsScreen,
  'wallets/archived': page('Arsip'),
  'wallets/[id]/index': WalletDetailScreen,
  'wallets/[id]/balance': BalanceScreen,
  'wallets/[id]/adjust': page('Sesuaikan'),
  'wallets/[id]/edit': page('Ubah'),
  'records/new': page('Catat'),
  'records/[id]': page('Detail'),
};
async function open(id: string) {
  await renderRouter(pages, { initialUrl: '/wallets', wrapper: createWrapper(context) });
  await testRouter.push(`/wallets/${id}`);
}
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const row = (label: string) => screen.findByLabelText(label);
const expectPath = (path: string) => waitFor(() => expect(screen).toHavePathname(path));

describe('page of a wallet', () => {
  it('CAT-3: Masuk and Keluar of this month include transfers, and the heading says so', async () => {
    await fixtures.addWallet('BCA', 2_000_000, {
      type: 'bank',
      openingDate: parseLocalDate('2026-11-01'),
    });
    await fixtures.addWallet('Tunai', 100_000, { openingDate: parseLocalDate('2026-11-01') });
    const toCash = { walletId: 'BCA', destinationWalletId: 'Tunai' };
    await saveRecord(context, fixtures.transfer({ ...toCash, amount: rupiah(1_000_000) }));
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', amount: rupiah(312_000) }));
    await saveRecord(
      context,
      fixtures.income({ walletId: 'Tunai', date: parseLocalDate('2026-11-30') }),
    );
    await open('Tunai');
    expect(
      await screen.findByRole('header', { name: 'Desember, termasuk transfer' }),
    ).toBeOnTheScreen();
    expect(await row('Masuk, +Rp\u00a01.000.000')).toBeOnTheScreen();
    expect(await row('Keluar, −Rp\u00a0312.000')).toBeOnTheScreen();
    expect(await button('Kopi, Makan & Minum, −Rp\u00a0312.000')).toBeOnTheScreen();
    expect(await button('Gaji, Gaji, +Rp\u00a050.000')).toBeOnTheScreen();
    await press('Tarik tunai, BCA ke Tunai, Rp\u00a01.000.000');
    await expectPath('/records/transfer');
  });

  it('decision 75: an adjustment is a record and not a part of Masuk', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(200_000),
    });
    await open('Tunai');
    expect(await button('Penyesuaian saldo, Tunai, +Rp\u00a0100.000')).toBeOnTheScreen();
    expect(await row('Masuk, Rp\u00a00')).toBeOnTheScreen();
    expect(await row('Keluar, Rp\u00a00')).toBeOnTheScreen();
  });

  it('CAT-1: a tap on the balance opens the calculation', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await open('Tunai');
    expect(await screen.findByRole('header', { name: 'Tunai' })).toBeOnTheScreen();
    expect(screen.getByText('Lihat hitungan')).toBeOnTheScreen();
    await press('Saldo, Rp\u00a0100.000, 100% dari saldo pribadi, Lihat hitungan');
    await expectPath('/wallets/Tunai/balance');
    expect(await row('Saldo awal, 1 Des, Rp\u00a0100.000')).toBeOnTheScreen();
  });

  it('UMUM-3: a wallet without records has one next step', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await open('Tunai');
    expect(await screen.findByText('Belum ada catatan')).toBeOnTheScreen();
    expect(await row('Masuk, Rp\u00a00')).toBeOnTheScreen();
    await press('Catat transaksi');
    await expectPath('/records/new');
  });

  it('says that a small share is less than 1%', async () => {
    await fixtures.addWallet('Kecil', 1_000);
    await fixtures.addWallet('BCA', 9_000_000, { type: 'bank' });
    await open('Kecil');
    expect(await screen.findByText('Kurang dari 1% dari saldo pribadi')).toBeOnTheScreen();
  });

  it('shows what a credit card owes, without a share', async () => {
    await fixtures.addWallet('Kartu', 500_000, { type: 'credit_card' });
    await fixtures.addWallet('Tunai', 100_000);
    await open('Kartu');
    expect(await button('Terutang, Rp\u00a0500.000, Lihat hitungan')).toBeOnTheScreen();
    expect(screen.queryByText(/dari saldo pribadi/)).toBeNull();
  });

  it('shows how much a credit card is overpaid', async () => {
    await fixtures.addWallet('Kartu', -50_000, { type: 'credit_card' });
    await open('Kartu');
    expect(await button('Lebih bayar, Rp\u00a050.000, Lihat hitungan')).toBeOnTheScreen();
  });

  it.each([
    ['Sesuaikan saldo', '/wallets/Tunai/adjust'],
    ['Ubah dompet', '/wallets/Tunai/edit'],
  ])('%s opens its page', async (name, path) => {
    await fixtures.addWallet('Tunai', 100_000);
    await open('Tunai');
    await press(name);
    await expectPath(path);
  });

  it('an archived wallet cannot change, and its next step is Diarsipkan', async () => {
    await fixtures.addWallet('Lama', 0);
    await archiveWallet(context, 'Lama');
    await open('Lama');
    await press('Buka Diarsipkan');
    await expectPath('/wallets/archived');
    await testRouter.back();
    await button('Saldo, Rp\u00a00, Lihat hitungan');
    expect(screen.queryByRole('button', { name: 'Sesuaikan saldo' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ubah dompet' })).toBeNull();
    expect(screen.queryByText(/dari saldo pribadi/)).toBeNull();
  });

  it('shows a calm page for an unknown wallet', async () => {
    await open('unknown');
    expect(await screen.findByText('Dompet tidak ditemukan')).toBeOnTheScreen();
    await press('Kembali ke Dompet');
    await expectPath('/wallets');
  });
});
