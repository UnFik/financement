import { fireEvent, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { hasRecords } from '@/data/records/recordTotals';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { useCreateWallet } from '@/hooks/queries/useWallets';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';

let context: TestData;
let fixtures: RecordFixtures;

const NewWalletPage = () => {
  const router = useRouter();
  const { mutate } = useCreateWallet();
  const save = () =>
    mutate(
      {
        id: 'Tabungan',
        name: 'Tabungan',
        type: 'bank',
        shownOpeningBalance: rupiah(10_000),
        openingDate: parseLocalDate('2026-12-21'),
      },
      { onSuccess: () => router.back() },
    );
  return <Text onPress={save}>Simpan dompet</Text>;
};

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'records/new': NewRecordScreen,
  'records/[id]/saved': () => <Text>Tersimpan</Text>,
  'wallets/new': NewWalletPage,
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const row = (name: string | RegExp) => screen.getByRole('radio', { name });
const choose = (name: string | RegExp) => fireEvent.press(row(name));
const nameInput = () => screen.getByLabelText('Nama');
const closePanel = () => fireEvent.press(screen.getAllByRole('button', { name: 'Tutup' }).at(-1)!);

async function typeAmount(...keys: string[]) {
  for (const key of keys) await press(key);
}

async function openTransfer() {
  await renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });
  await testRouter.push('/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
  await press('Pengeluaran');
  await choose('Transfer');
}

async function enterWithdrawal() {
  await openTransfer();
  await typeAmount('5', '0', '000');
  await fireEvent.changeText(nameInput(), 'Tarik tunai');
}

async function enterFee() {
  await press('Biaya transfer, Tidak ada');
  for (const digit of ['2', '5', '0', '0']) {
    await fireEvent.press(screen.getAllByRole('button', { name: digit })[0]!);
  }
  await fireEvent.press(screen.getAllByRole('button', { name: 'Simpan' })[0]!);
}

beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

describe('transfer between two wallets', () => {
  beforeEach(async () => {
    await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank' });
    await fixtures.addWallet('Tunai', 200_000);
  });

  it('CAT-12: shows two wallets and the fee in place of the category', async () => {
    await openTransfer();
    expect(button('Dari, Rekening Utama')).toBeOnTheScreen();
    expect(button('Ke, Tunai')).toBeOnTheScreen();
    expect(button('Biaya transfer, Tidak ada')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Kategori/ })).toBeNull();
    expect(screen.queryByText('Transfer perlu dua dompet')).toBeNull();
  });

  it('CAT-4: only the fee makes the source smaller than the amount', async () => {
    await enterWithdrawal();
    await enterFee();
    expect(
      button('Biaya transfer, Rp\u00a02.500, Total berkurang Rp\u00a052.500'),
    ).toBeOnTheScreen();
    await press('Simpan');
    await screen.findByText('Tersimpan');
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(947_500));
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(250_000));
  });

  it('CAT-4: "Hapus biaya" keeps the other input', async () => {
    await enterWithdrawal();
    await enterFee();
    await press(/^Biaya transfer/);
    expect(screen.getByText('Dicatat sebagai pengeluaran Biaya admin.')).toBeOnTheScreen();
    await press('Hapus biaya');
    expect(button('Biaya transfer, Tidak ada')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Tarik tunai');
    await press('Simpan');
    await screen.findByText('Tersimpan');
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(950_000));
  });

  it('PRD 4.3: the wallet of the other side is not a possible choice', async () => {
    await enterWithdrawal();
    await press('Ke, Tunai');
    const source = row(/^Rekening Utama/);
    expect(source).toBeDisabled();
    expect(screen.getByText('Sudah dipakai di Dari')).toBeOnTheScreen();
    await fireEvent.press(source);
    await closePanel();
    expect(button('Ke, Tunai')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Tarik tunai');
    await press('Dari, Rekening Utama');
    expect(row(/^Tunai/)).toBeDisabled();
    expect(screen.getByText('Sudah dipakai di Ke')).toBeOnTheScreen();
  });

  it('decision 90: "Tukar Dari dan Ke" changes the direction and keeps the other input', async () => {
    await enterWithdrawal();
    await enterFee();
    await press('Tukar Dari dan Ke');
    expect(button('Dari, Tunai')).toBeOnTheScreen();
    expect(button('Ke, Rekening Utama')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Tarik tunai');
    await press('Simpan');
    await screen.findByText('Tersimpan');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(147_500));
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(1_050_000));
  });

  it('CAT-2: shows the errors together and keeps the two wallets', async () => {
    await openTransfer();
    await press('Simpan');
    expect(await screen.findByText('Isi nominal di atas nol')).toBeOnTheScreen();
    expect(screen.getByText('Isi nama dulu, misalnya Tarik tunai')).toBeOnTheScreen();
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(button('Dari, Rekening Utama')).toBeOnTheScreen();
    expect(button('Ke, Tunai')).toBeOnTheScreen();
    expect(await hasRecords(context)).toBe(false);
  });

  it('a new wallet becomes the destination and the input stays', async () => {
    await enterWithdrawal();
    await press('Ke, Tunai');
    await press(/^Tambah dompet/);
    await fireEvent.press(await screen.findByText('Simpan dompet'));
    expect(await screen.findByLabelText('Ke, Tabungan')).toBeOnTheScreen();
    expect(button('Dari, Rekening Utama')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Tarik tunai');
  });

  it('CAT-7: opens with the balance of the wallet that must become empty', async () => {
    await renderRouter(pages, {
      initialUrl: '/records/new?moveBalanceOf=Tunai',
      wrapper: createWrapper(context),
    });
    expect(await screen.findByRole('button', { name: 'Dari, Tunai' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Nominal, Rp\u00a0200.000')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Pindah saldo');
    expect(button('Ke, Rekening Utama')).toBeEnabled();
    await press('Simpan');
    await screen.findByText('Tersimpan');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(0));
    expect(await fixtures.balanceOf('Rekening Utama')).toEqual(rupiah(1_200_000));
  });
});

describe('transfer with one wallet', () => {
  beforeEach(() => fixtures.addWallet('Tunai', 100_000));

  it('CAT-3: asks for a second wallet and saves no transfer', async () => {
    await enterWithdrawal();
    expect(screen.getByText('Transfer perlu dua dompet')).toBeOnTheScreen();
    expect(screen.getByText('Tambah satu dompet dulu.')).toBeOnTheScreen();
    await press('Batal');
    expect(screen.queryByText('Transfer perlu dua dompet')).toBeNull();
    expect(button('Ke, Pilih dompet')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tukar Dari dan Ke' })).toBeNull();
    await press('Simpan');
    expect(await screen.findByLabelText('Ke, Pilih dompet, Wajib dipilih')).toBeOnTheScreen();
    expect(await hasRecords(context)).toBe(false);
  });

  it('CAT-3: "Tambah dompet" gives the destination', async () => {
    await openTransfer();
    await press('Tambah dompet');
    await fireEvent.press(await screen.findByText('Simpan dompet'));
    expect(await screen.findByLabelText('Ke, Tabungan')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('Transfer perlu dua dompet')).toBeNull());
  });
});

describe('transfer from before the opening balance', () => {
  const openingOf = async (id: string) => {
    const wallet = await fixtures.wallet(id);
    return [wallet?.openingBalance, wallet?.openingDate, wallet?.balance];
  };

  async function saveOnTheNineteenth() {
    await press('Pribadi · Hari ini');
    await press(/19 Des/);
    await press(/^Pakai/);
    await press('Simpan');
    await screen.findByText('Sebelum saldo awal');
  }

  it('PRD 4.4: moves the opening balance of the two wallets', async () => {
    const openingDate = parseLocalDate('2026-12-21');
    await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank', openingDate });
    await fixtures.addWallet('Tunai', 200_000, { openingDate });
    await enterWithdrawal();
    await enterFee();
    await saveOnTheNineteenth();
    expect(screen.getByText(/^Saldo awal Rekening Utama dan Tunai dicatat 21 Des\./)).toBeVisible();
    expect(await hasRecords(context)).toBe(false);
    await press('Majukan saldo awal ke 19 Des');
    await screen.findByText('Tersimpan');
    expect(await openingOf('Rekening Utama')).toEqual([
      rupiah(1_052_500),
      '2026-12-19',
      rupiah(1_000_000),
    ]);
    expect(await openingOf('Tunai')).toEqual([rupiah(150_000), '2026-12-19', rupiah(200_000)]);
  });

  it('PRD 4.4: moves only the wallet with a later date', async () => {
    await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank' });
    await fixtures.addWallet('Tunai', 200_000, { openingDate: parseLocalDate('2026-12-21') });
    await enterWithdrawal();
    await saveOnTheNineteenth();
    expect(screen.getByText(/^Saldo awal Tunai dicatat 21 Des\./)).toBeVisible();
    await press('Majukan saldo awal ke 19 Des');
    await screen.findByText('Tersimpan');
    expect(await openingOf('Tunai')).toEqual([rupiah(150_000), '2026-12-19', rupiah(200_000)]);
    expect(await openingOf('Rekening Utama')).toEqual([
      rupiah(1_000_000),
      '2026-12-01',
      rupiah(950_000),
    ]);
  });
});
