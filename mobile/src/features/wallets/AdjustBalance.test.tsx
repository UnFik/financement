import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { AdjustBalanceScreen } from './AdjustBalanceScreen';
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
  'wallets/archived': () => null,
  'wallets/[id]/adjust': AdjustBalanceScreen,
};
async function open(id: string) {
  await renderRouter(pages, { initialUrl: '/wallets', wrapper: createWrapper(context) });
  await testRouter.push(`/wallets/${id}/adjust`);
}
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
async function enter(from: string, digits: number, keys: readonly string[]) {
  await press(from);
  for (let index = 0; index < digits; index += 1) await press('Hapus angka');
  for (const key of keys) await press(key);
  await press('Simpan');
}
const save = () => press('Simpan penyesuaian');
const expectList = () => waitFor(() => expect(screen).toHavePathname('/wallets'));

const adjustments = () =>
  context.database.all<{ amount: number; local_date: string }>(
    "SELECT amount, local_date FROM records WHERE type = 'adjustment'",
  );

describe('Sesuaikan saldo', () => {
  it('AKSES-6: shows a lower balance before the save and saves it as a record', async () => {
    await fixtures.addWallet('Tunai', 1_450_000);
    await open('Tunai');
    expect(await screen.findByText('Saldo tercatat')).toBeOnTheScreen();
    expect(screen.getByLabelText('Penyesuaian, Rp\u00a00, Saldo tetap')).toBeOnTheScreen();
    await enter('Saldo sebenarnya, Rp\u00a01.450.000', 5, ['4', '0', '000']);
    expect(screen.getByLabelText('Penyesuaian, −Rp\u00a010.000, Saldo turun')).toBeOnTheScreen();
    expect(screen.getByText('Rp\u00a01.450.000')).toBeOnTheScreen();
    expect(await adjustments()).toEqual([]);
    await save();
    await expectList();
    expect(await button('Tunai, Rp\u00a01.440.000')).toBeOnTheScreen();
    expect(await adjustments()).toEqual([{ amount: -1_000_000, local_date: '2026-12-21' }]);
  });

  it('PRD 4.4: shows and saves a higher balance', async () => {
    await fixtures.addWallet('Tunai', 1_450_000);
    await open('Tunai');
    await enter('Saldo sebenarnya, Rp\u00a01.450.000', 5, ['6', '0', '000']);
    expect(screen.getByLabelText('Penyesuaian, +Rp\u00a010.000, Saldo naik')).toBeOnTheScreen();
    await save();
    await expectList();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(1_460_000));
  });

  it('PRD 4.4: accepts Rp 0', async () => {
    await fixtures.addWallet('Tunai', 5_000);
    await open('Tunai');
    await enter('Saldo sebenarnya, Rp\u00a05.000', 4, []);
    await save();
    await expectList();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(0));
  });

  it('PRD 4.4: makes no record without a difference', async () => {
    await fixtures.addWallet('Tunai', 1_450_000);
    await open('Tunai');
    await save();
    await expectList();
    expect(await adjustments()).toEqual([]);
  });

  it('CAT-8: two fast taps make one adjustment', async () => {
    await fixtures.addWallet('Tunai', 5_000);
    await open('Tunai');
    await enter('Saldo sebenarnya, Rp\u00a05.000', 4, []);
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => (finish = resolve));
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write.call(context.database, work);
    });
    await save();
    await fireEvent.press(screen.getByRole('button', { name: 'Simpan penyesuaian' }));
    await act(async () => finish());
    await expectList();
    expect(await adjustments()).toHaveLength(1);
  });

  it('decision 89: the keypad has no key for an amount below Rp 0', async () => {
    await fixtures.addWallet('Tunai', 5_000);
    await open('Tunai');
    await press('Saldo sebenarnya, Rp\u00a05.000');
    await screen.findByRole('button', { name: '000' });
    expect(screen.queryByRole('button', { name: /^[-−+±,]$|minus/i })).toBeNull();
  });

  it('CAT-10: a card uses the owed amount', async () => {
    await fixtures.addWallet('Kartu', 500_000, { type: 'credit_card' });
    await open('Kartu');
    expect(await screen.findByText('Saldo terutang tercatat')).toBeOnTheScreen();
    await enter('Saldo terutang sebenarnya, Rp\u00a0500.000', 5, ['5', '0', '000']);
    expect(screen.getByLabelText('Penyesuaian, +Rp\u00a050.000, Utang naik')).toBeOnTheScreen();
    await save();
    await expectList();
    expect(await fixtures.balanceOf('Kartu')).toEqual(rupiah(-550_000));
  });

  it('CAT-10, decision 99: an overpaid card shows the recorded amount without a minus', async () => {
    await fixtures.addWallet('Kartu', -50_000, { type: 'credit_card' });
    await open('Kartu');
    const label = await screen.findByText('Lebih bayar tercatat');
    expect(within(label.parent!).getByText('Rp\u00a050.000')).toBeOnTheScreen();
    expect(screen.queryByText('Saldo terutang tercatat')).toBeNull();
  });

  it('CAT-2: a failed save keeps the amount', async () => {
    await fixtures.addWallet('Tunai', 5_000);
    await open('Tunai');
    await enter('Saldo sebenarnya, Rp\u00a05.000', 4, []);
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await save();
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    await press('Coba lagi');
    await expectList();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(0));
  });

  it('PRD 4.4: an archived wallet shows the way to activate it', async () => {
    await fixtures.addWallet('Uang harian', 0);
    await archiveWallet(context, 'Uang harian');
    await open('Uang harian');
    expect(await screen.findByText('Uang harian diarsipkan')).toBeOnTheScreen();
    await press('Buka Diarsipkan');
    expect(screen).toHavePathname('/wallets/archived');
  });
});
