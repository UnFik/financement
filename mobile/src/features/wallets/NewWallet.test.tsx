import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { Stack, useRouter } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { Button } from '@/components/Button';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { archiveWallet, listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { BalanceScreen } from './BalanceScreen';
import { NewWalletScreen } from './NewWalletScreen';
import { WalletsScreen } from './WalletsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

function EntryForm() {
  const router = useRouter();
  return (
    <>
      <Text>Formulir</Text>
      <Button label="Dompet baru" onPress={() => router.push('/wallets/new?from=record')} />
    </>
  );
}

const pages = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  'records/new': EntryForm,
  'wallets/index': WalletsScreen,
  'wallets/new': NewWalletScreen,
  'wallets/[id]/balance': BalanceScreen,
};
const open = (initialUrl: string) =>
  renderRouter(pages, { initialUrl, wrapper: createWrapper(context) });
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const enterName = async (name: string) =>
  fireEvent.changeText(await screen.findByLabelText('Nama dompet'), name);

async function openNew() {
  await open('/wallets');
  await testRouter.push('/wallets/new');
  await button('Simpan');
}

async function enterBalance(keys: readonly string[]) {
  await press('Saldo awal, Rp\u00a00');
  for (const key of keys) await press(key);
  const [saveAmount] = await screen.findAllByRole('button', { name: 'Simpan' });
  if (saveAmount) await fireEvent.press(saveAmount);
}

describe('Tambah dompet', () => {
  it('CAT-1: a new wallet opens its calculation, and back goes to Dompet', async () => {
    await openNew();
    expect(screen.getByRole('header', { name: 'Tambah dompet' })).toBeOnTheScreen();
    await enterName('Tunai');
    await enterBalance(['1', '0', '0', '000']);
    await press('Simpan');
    expect(await screen.findByRole('header', { name: 'Hitungan saldo' })).toBeOnTheScreen();
    expect(await screen.findByLabelText('Saldo awal, 21 Des, Rp\u00a0100.000')).toBeOnTheScreen();
    expect(screen.getByText('Saldo sekarang')).toBeOnTheScreen();
    expect(screen.queryByText('Penyesuaian')).toBeNull();
    await press('Kembali');
    await waitFor(() => expect(screen).toHavePathname('/wallets'));
    expect(await button('Tunai, Tunai, Rp\u00a0100.000')).toBeOnTheScreen();
  });

  it('goes back to the entry form that asked for a wallet', async () => {
    await open('/records/new');
    await press('Dompet baru');
    await enterName('GoPay');
    await press('Jenis, Tunai');
    await fireEvent.press(
      await screen.findByRole('radio', { name: 'Dompet digital, Saldo di aplikasi pembayaran' }),
    );
    await press('Simpan');
    await waitFor(() => expect(screen).toHavePathname('/records/new'));
    expect(await listWallets(context)).toMatchObject([
      { name: 'GoPay', type: 'digital', balance: rupiah(0) },
    ]);
  });

  it('keeps an owed balance of a credit card below zero', async () => {
    await openNew();
    await enterName('Kartu pribadi');
    await press('Jenis, Tunai');
    await fireEvent.press(
      await screen.findByRole('radio', { name: 'Kartu kredit, Dicatat sebagai utang' }),
    );
    await press('Saldo awal terutang, Rp\u00a00');
    for (const key of ['5', '0', '0', '000']) await press(key);
    const [saveAmount] = await screen.findAllByRole('button', { name: 'Simpan' });
    if (saveAmount) await fireEvent.press(saveAmount);
    await press('Simpan');
    expect(await screen.findByText('Terutang sekarang')).toBeOnTheScreen();
    expect(await listWallets(context)).toMatchObject([{ balance: rupiah(-500_000) }]);
  });

  it('asks for a name, and refuses the name of an active and of an archived wallet', async () => {
    await fixtures.addWallet('BCA', 0, { type: 'bank' });
    await fixtures.addWallet('Lama', 0);
    await archiveWallet(context, 'Lama');
    await openNew();
    await press('Simpan');
    expect(await screen.findByText('Isi nama dompet dulu, misalnya Uang harian')).toBeOnTheScreen();
    await enterName(' bca ');
    await press('Simpan');
    expect(await screen.findByText('Dompet BCA sudah ada. Pakai nama lain.')).toBeOnTheScreen();
    await enterName('lama');
    await press('Simpan');
    expect(await screen.findByText('Dompet Lama sudah ada. Pakai nama lain.')).toBeOnTheScreen();
    expect(await listWallets(context)).toHaveLength(1);
  });

  it('makes one wallet from two fast taps', async () => {
    await openNew();
    await enterName('Tunai');
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => (finish = resolve));
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write.call(context.database, work);
    });
    await press('Simpan');
    await press('Simpan');
    await act(async () => finish());
    await screen.findByRole('header', { name: 'Hitungan saldo' });
    expect(await listWallets(context)).toHaveLength(1);
  });

  it('keeps the input when the save fails, and saves it on the next try', async () => {
    await openNew();
    await enterName('Tunai');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Simpan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Tunai')).toBeOnTheScreen();
    await press('Coba lagi');
    await screen.findByRole('header', { name: 'Hitungan saldo' });
    expect(await listWallets(context)).toMatchObject([{ name: 'Tunai' }]);
  });
});
