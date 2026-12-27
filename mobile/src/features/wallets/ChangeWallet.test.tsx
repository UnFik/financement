import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { archiveWallet, listWallets } from '@/data/wallets/walletRepository';
import { getWalletCalculation } from '@/data/wallets/walletTotals';
import { rupiah } from '@/domain/money';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { ChangeWalletScreen } from './ChangeWalletScreen';
import { WalletsScreen } from './WalletsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

const pages = {
  _layout: PageStack,
  'wallets/index': WalletsScreen,
  'wallets/[id]/edit': ChangeWalletScreen,
};
async function open(id: string) {
  await renderRouter(pages, { initialUrl: '/wallets', wrapper: createWrapper(context) });
  await testRouter.push(`/wallets/${id}/edit`);
}
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
async function enterAmount(from: string, digits: number, keys: readonly string[]) {
  await press(from);
  for (let index = 0; index < digits; index += 1) await press('Hapus angka');
  for (const key of keys) await press(key);
  const [saveAmount] = await screen.findAllByRole('button', { name: 'Simpan' });
  if (saveAmount) await fireEvent.press(saveAmount);
}
const enterName = (name: string) =>
  fireEvent.changeText(screen.getByLabelText('Nama dompet'), name);
const expectList = () => waitFor(() => expect(screen).toHavePathname('/wallets'));

describe('Ubah dompet', () => {
  it('CAT-5: a new opening balance changes the balance and Saldo pribadi', async () => {
    await fixtures.addWallet('Tunai', 1_500_000);
    await fixtures.addWallet('BCA', 200_000, { type: 'bank' });
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', amount: rupiah(50_000) }));
    expect(personalBalance(await listWallets(context))).toEqual(rupiah(1_650_000));
    await open('Tunai');
    await enterAmount('Saldo awal, Rp\u00a01.500.000', 7, ['1', '6', '0', '0', '000']);
    await press('Simpan');
    await expectList();
    expect(await screen.findByText('Rp\u00a01.750.000')).toBeOnTheScreen();
    expect(await button('Uang tunai, Tunai, Rp\u00a01.550.000')).toBeOnTheScreen();
  });

  it('CAT-5: an old record shows the new name', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai' }));
    await open('Tunai');
    await button('Simpan');
    await enterName(' Uang harian ');
    await press('Simpan');
    await expectList();
    expect(await getRecord(context, 'coffee')).toMatchObject({ wallet: { name: 'Uang harian' } });
  });

  it('CAT-5: a new balance date keeps the balance and is in the calculation', async () => {
    await fixtures.addWallet('Tunai', 100_000, { openingDate: '2026-12-21' });
    await open('Tunai');
    await press('Tanggal saldo, 21 Des 2026');
    await press('Selasa, 1 Des 2026');
    await press('Pakai 1 Desember');
    await press('Simpan');
    await expectList();
    expect(await getWalletCalculation(context, 'Tunai')).toMatchObject({
      openingDate: '2026-12-01',
      balance: rupiah(100_000),
    });
  });

  it('PRD 4.4: refuses a date after the first record and keeps the input', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', date: '2026-12-19' }));
    await open('Tunai');
    await button('Simpan');
    await enterName('Uang harian');
    await press('Tanggal saldo, 1 Des 2026');
    await press('Minggu, 20 Des 2026');
    await press('Pakai 20 Desember');
    await press('Simpan');
    expect(
      await screen.findByText('Paling akhir 19 Des, tanggal catatan pertama dompet ini.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama dompet')).toHaveDisplayValue('Uang harian');
    expect(await listWallets(context)).toMatchObject([
      { name: 'Tunai', openingDate: '2026-12-01' },
    ]);
    await press('Tanggal saldo, 20 Des 2026');
    await press('Sabtu, 19 Des 2026');
    await press('Pakai 19 Desember');
    await press('Simpan');
    await expectList();
    expect(await listWallets(context)).toMatchObject([
      { name: 'Uang harian', openingDate: '2026-12-19', balance: rupiah(82_000) },
    ]);
  });

  it('PRD 2.1: changes the type between ordinary types only', async () => {
    await fixtures.addWallet('GoPay', 150_000, { type: 'bank' });
    await open('GoPay');
    await press('Jenis, Rekening bank');
    expect(await screen.findByRole('radio', { name: /^Kartu kredit/ })).toBeDisabled();
    await fireEvent.press(
      screen.getByRole('radio', { name: 'Dompet digital, Saldo di aplikasi pembayaran' }),
    );
    await press('Simpan');
    await expectList();
    expect(await button('Digital, GoPay, Rp\u00a0150.000')).toBeOnTheScreen();
  });

  it('CAT-10: a card shows its owed amount and keeps its type', async () => {
    await fixtures.addWallet('Kartu', 500_000, { type: 'credit_card' });
    await open('Kartu');
    expect(await button('Saldo awal terutang, Rp\u00a0500.000')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Jenis/ })).toBeNull();
    await enterName('Kartu pribadi');
    await press('Simpan');
    await expectList();
    expect(await listWallets(context)).toMatchObject([
      { name: 'Kartu pribadi', type: 'credit_card', balance: rupiah(-500_000) },
    ]);
  });

  it('decision 54: the opening balance of the skipped wallet comes later', async () => {
    await fixtures.addWallet('Tunai', 0);
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', amount: rupiah(25_500) }));
    await open('Tunai');
    await enterAmount('Saldo awal, Rp\u00a00', 0, ['1', '0', '0', '000']);
    await press('Simpan');
    await expectList();
    expect(await button('Uang tunai, Tunai, Rp\u00a074.500')).toBeOnTheScreen();
  });

  it('CAT-2: refuses the name of a different wallet, also in the archive', async () => {
    await fixtures.addWallet('bca', 0);
    await fixtures.addWallet('Uang harian', 0);
    await archiveWallet(context, 'Uang harian');
    await open('bca');
    await button('Simpan');
    await enterName('uang harian');
    await press('Simpan');
    expect(
      await screen.findByText('Dompet Uang harian sudah ada. Pakai nama lain.'),
    ).toBeOnTheScreen();
    await enterName('BCA');
    await press('Simpan');
    await expectList();
    expect(await listWallets(context)).toMatchObject([{ name: 'BCA' }]);
  });

  it('CAT-2: a failed save keeps the input', async () => {
    await fixtures.addWallet('Tunai', 0);
    await open('Tunai');
    await button('Simpan');
    await enterName('Dompet kecil');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Simpan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    await press('Coba lagi');
    await expectList();
    expect(await listWallets(context)).toMatchObject([{ name: 'Dompet kecil' }]);
  });

  it('UMUM-3: an unknown wallet gives the way back to the list', async () => {
    await open('one');
    expect(await screen.findByText('Dompet tidak ditemukan')).toBeOnTheScreen();
    await press('Kembali ke Dompet');
    await act(async () => {});
    expect(screen).toHavePathname('/wallets');
  });
});
