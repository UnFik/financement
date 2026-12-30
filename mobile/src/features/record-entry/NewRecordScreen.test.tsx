import { fireEvent, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { hasRecords } from '@/data/records/recordTotals';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { DataProvider } from '@/hooks/DataProvider';
import { useCreateWallet } from '@/hooks/queries/useWallets';
import { t } from '@/i18n';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';

let context: TestData;
let fixtures: RecordFixtures;

const OtherPage = () => {
  const router = useRouter();
  return <Text onPress={() => router.back()}>Halaman lain</Text>;
};

const NewWalletPage = () => {
  const router = useRouter();
  const { mutate } = useCreateWallet();
  const save = () =>
    mutate(
      {
        id: 'Dompet kerja',
        name: 'Dompet kerja',
        type: 'digital',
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
  'later/[part]': OtherPage,
  'wallets/new': NewWalletPage,
};

async function expectForm(...values: string[]) {
  for (const value of values) await screen.findByLabelText(value);
}

async function openForm(wrapper = createWrapper(context)) {
  await renderRouter(pages, { initialUrl: '/', wrapper });
  await testRouter.push('/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const choose = (name: string | RegExp) => fireEvent.press(screen.getByRole('radio', { name }));
const nameInput = () => screen.getByLabelText('Nama');

async function typeAmount(...keys: string[]) {
  for (const key of keys) await press(key);
}

async function selectType(from: string, to: string) {
  await press(from);
  await choose(to);
}

beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
  await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank' });
});

describe('new record form', () => {
  it('CAT-1: opens a new expense with its start values', async () => {
    await openForm();
    expect(button('Pengeluaran')).toBeOnTheScreen();
    expect(screen.getByText('Pribadi · Hari ini')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nominal, Rp\u00a00')).toBeOnTheScreen();
    expect(nameInput()).toHaveProp('placeholder', 'Tulis nama');
    expect(nameInput()).toHaveDisplayValue('');
    expect(button('Kategori, Pilih kategori')).toBeOnTheScreen();
    expect(button('Dompet, Tunai')).toBeOnTheScreen();
  });

  it('CAT-1: selects the last wallet of each type', async () => {
    await saveRecord(context, fixtures.expense({ walletId: 'Rekening Utama' }));
    await saveRecord(context, fixtures.income({ walletId: 'Tunai' }));
    await openForm();
    expect(button('Dompet, Rekening Utama')).toBeOnTheScreen();
    await selectType('Pengeluaran', 'Pemasukan');
    expect(button('Dompet, Tunai')).toBeOnTheScreen();
  });

  it('CAT-1: starts with the values of now after a change on a different page', async () => {
    await openForm();
    expect(button('Dompet, Tunai')).toBeOnTheScreen();
    await press('Tutup');
    await saveRecord(context, fixtures.expense({ walletId: 'Rekening Utama' }));
    await testRouter.push('/records/new');
    await screen.findByRole('button', { name: 'Pengeluaran' });
    expect(button('Dompet, Rekening Utama')).toBeOnTheScreen();
  });

  it('CAT-12: gives a mark to the current type and keeps the amount and the name', async () => {
    await openForm();
    await typeAmount('5', '0', '000');
    await fireEvent.changeText(nameInput(), 'Bonus');
    await press('Pengeluaran');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Pengeluaran' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pemasukan' })).not.toBeChecked();
    await choose('Pemasukan');
    expect(button('Pemasukan')).toBeOnTheScreen();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByLabelText('Nominal, Rp\u00a050.000')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Bonus');
  });

  it('shows the short notice of a test version', async () => {
    const Wrapper = createWrapper(context);
    await openForm(({ children }) => (
      <Wrapper>
        <DataProvider context={context} isEncrypted={false}>
          {children}
        </DataProvider>
      </Wrapper>
    ));
    expect(screen.getByText(t('start.testNoticeShort'))).toBeOnTheScreen();
  });

  it('hides the amount keys while the name has the focus', async () => {
    await openForm();
    await fireEvent(nameInput(), 'focus');
    expect(screen.queryByRole('button', { name: '000' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ubah nama' })).toBeNull();
    await fireEvent(nameInput(), 'blur');
    expect(button('000')).toBeOnTheScreen();
  });

  it('closes without a record', async () => {
    await openForm();
    await typeAmount('5', '000');
    await fireEvent.changeText(nameInput(), 'Kopi');
    await press('Tutup');
    await press('Buang');
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(await hasRecords(context)).toBe(false);
  });

  it('opens the camera of a later stage and keeps the input', async () => {
    await openForm();
    await typeAmount('1', '8', '000');
    await fireEvent.changeText(nameInput(), 'Kopi');
    await press('Foto struk');
    await waitFor(() => expect(screen).toHavePathname('/later/camera'));
    await testRouter.back('/records/new');
    expect(screen.getByLabelText('Nominal, Rp\u00a018.000')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Kopi');
    await selectType('Pengeluaran', 'Pemasukan');
    expect(screen.queryByRole('button', { name: 'Foto struk' })).toBeNull();
  });
});

describe('choices of the form', () => {
  beforeEach(async () => {
    await openForm();
    await typeAmount('1', '8', '000');
    await fireEvent.changeText(nameInput(), 'Kopi');
  });

  it('CAT-13: a category changes only the category', async () => {
    await press('Kategori, Pilih kategori');
    await choose('Makan & Minum, Kategori');
    await expectForm(
      'Kategori, Makan & Minum',
      'Dompet, Tunai',
      'Pribadi · Hari ini',
      'Nominal, Rp\u00a018.000',
    );
    expect(nameInput()).toHaveDisplayValue('Kopi');
  });

  it('CAT-13: shows only the categories of an income for an income', async () => {
    await selectType('Pengeluaran', 'Pemasukan');
    await press('Kategori, Pilih kategori');
    expect(screen.queryByRole('radio', { name: /^Makan & Minum/ })).toBeNull();
    await choose('Gaji, Kategori pemasukan');
    await expectForm('Kategori, Gaji', 'Dompet, Tunai', 'Nominal, Rp\u00a018.000');
  });

  it('CAT-13: a wallet changes only the wallet of the current type', async () => {
    await press('Dompet, Tunai');
    await choose(/^Rekening Utama/);
    await expectForm(
      'Dompet, Rekening Utama',
      'Kategori, Pilih kategori',
      'Pribadi · Hari ini',
      'Nominal, Rp\u00a018.000',
    );
    await selectType('Pengeluaran', 'Pemasukan');
    await expectForm('Dompet, Tunai');
  });

  it('CAT-13: a date changes only the date', async () => {
    await press('Pribadi · Hari ini');
    await press(/19 Des/);
    await press(/^Pakai/);
    await expectForm(
      'Pribadi · Sab, 19 Des',
      'Kategori, Pilih kategori',
      'Dompet, Tunai',
      'Nominal, Rp\u00a018.000',
    );
  });

  it('closes a panel without a change', async () => {
    await press('Dompet, Tunai');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Tutup' }).at(-1)!);
    expect(screen.queryByText('Pilih dompet')).toBeNull();
    await expectForm('Dompet, Tunai');
  });

  it('comes back from "Tambah dompet" with the new wallet and all input', async () => {
    await press('Kategori, Pilih kategori');
    await choose('Makan & Minum, Kategori');
    await press('Dompet, Tunai');
    await press(/^Tambah dompet/);
    await waitFor(() => expect(screen).toHavePathname('/wallets/new'));
    await fireEvent.press(screen.getByText('Simpan dompet'));
    await waitFor(() => expect(screen).toHavePathname('/records/new'));
    await expectForm(
      'Dompet, Dompet kerja',
      'Kategori, Makan & Minum',
      'Pribadi · Hari ini',
      'Nominal, Rp\u00a018.000',
    );
    expect(nameInput()).toHaveDisplayValue('Kopi');
  });
});
