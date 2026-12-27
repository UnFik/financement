import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { useState } from 'react';
import { PageStack } from '@/components/PageStack';
import { WalletPicker } from '@/components/WalletPicker';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { archiveWallet, listArchivedWallets, listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { useWallets } from '@/hooks/queries/useWallets';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { AdjustBalanceScreen } from './AdjustBalanceScreen';
import { ArchivedWalletsScreen } from './ArchivedWalletsScreen';
import { ChangeWalletScreen } from './ChangeWalletScreen';
import { WalletsScreen } from './WalletsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

function PickerPage() {
  const [selected, setSelected] = useState<string>();
  const { data } = useWallets();
  return (
    <WalletPicker
      isOpen={data !== undefined}
      use="expense"
      wallets={data ?? []}
      selectedId={selected}
      onSelect={setSelected}
      onAdd={jest.fn()}
      onClose={jest.fn()}
    />
  );
}

const pages = {
  _layout: PageStack,
  'wallets/index': WalletsScreen,
  'wallets/archived': ArchivedWalletsScreen,
  'wallets/[id]/index': () => null,
  'wallets/[id]/edit': ChangeWalletScreen,
  'wallets/[id]/adjust': AdjustBalanceScreen,
  'records/new': () => null,
  picker: PickerPage,
};
const show = () => renderRouter(pages, { initialUrl: '/wallets', wrapper: createWrapper(context) });
async function openForm(id: string) {
  await show();
  await testRouter.push(`/wallets/${id}`);
  await testRouter.push(`/wallets/${id}/edit`);
}
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const names = async () => (await listWallets(context)).map(({ name }) => name);
const expectList = () => waitFor(() => expect(screen).toHavePathname('/wallets'));

async function addFour() {
  await fixtures.addWallet('Rekening Utama', 24_800_000, { type: 'bank' });
  await fixtures.addWallet('Dompet digital', 2_150_000, { type: 'digital' });
  await fixtures.addWallet('Tunai', 1_450_000);
  await fixtures.addWallet('Uang harian', 18_000);
  await saveRecord(context, fixtures.expense({ walletId: 'Uang harian' }));
}

describe('archive of a wallet', () => {
  it('AKSES-6: asks first, and Batal keeps the wallet', async () => {
    await addFour();
    await openForm('Uang harian');
    await press('Arsipkan dompet');
    expect(await screen.findByText('Arsipkan Uang harian?')).toBeOnTheScreen();
    expect(
      screen.getByText('Hilang dari daftar dan pilihan dompet. Catatan lama tetap ada.'),
    ).toBeOnTheScreen();
    await press('Batal');
    expect(screen.queryByText('Arsipkan Uang harian?')).toBeNull();
    expect(await names()).toHaveLength(4);
  });

  it('PRD 2.1: archives an empty wallet and keeps its records', async () => {
    await addFour();
    await openForm('Uang harian');
    await press('Arsipkan dompet');
    await press('Arsipkan');
    await expectList();
    expect(await screen.findByText('3 dompet')).toBeOnTheScreen();
    expect(await button('Diarsipkan, 1 dompet')).toBeOnTheScreen();
    expect(await names()).toEqual(['Rekening Utama', 'Dompet digital', 'Tunai']);
    expect(await getRecord(context, 'coffee')).toMatchObject({ wallet: { name: 'Uang harian' } });
  });

  it('PRD 2.1: a wallet with money stays and opens the transfer of its balance', async () => {
    await addFour();
    await openForm('Tunai');
    await press('Arsipkan dompet');
    expect(await screen.findByText('Tunai masih punya saldo')).toBeOnTheScreen();
    expect(
      screen.getByText('Kosongkan Rp\u00a01.450.000 dulu, baru dompet ini bisa diarsipkan.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Arsipkan' })).toBeNull();
    await press('Batal');
    expect(screen.queryByText('Tunai masih punya saldo')).toBeNull();
    await press('Arsipkan dompet');
    await press('Pindahkan lewat transfer');
    expect(screen).toHavePathnameWithParams('/records/new?moveBalanceOf=Tunai');
    expect(await names()).toContain('Tunai');
  });

  it('PRD 2.1: an adjustment to Rp 0 makes the archive possible', async () => {
    await fixtures.addWallet('Tunai', 5_000);
    await openForm('Tunai');
    await press('Arsipkan dompet');
    await press('Sesuaikan saldo');
    expect(screen).toHavePathname('/wallets/Tunai/adjust');
    await press('Saldo sebenarnya, Rp\u00a05.000');
    for (let index = 0; index < 4; index += 1) await press('Hapus angka');
    await press('Simpan');
    await press('Simpan penyesuaian');
    await waitFor(() => expect(screen).toHavePathname('/wallets/Tunai/edit'));
    await press('Arsipkan dompet');
    expect(await screen.findByText('Arsipkan Tunai?')).toBeOnTheScreen();
    await press('Arsipkan');
    await expectList();
    expect(await listArchivedWallets(context)).toMatchObject([{ name: 'Tunai' }]);
  });

  it.each([
    {
      state: 'below zero',
      name: 'Dompet digital',
      type: 'digital',
      opening: 10_000,
      spent: 25_500,
      title: 'Saldo Dompet digital masih −Rp\u00a015.500',
      text: 'Jadikan Rp\u00a00 dulu, baru dompet ini bisa diarsipkan.',
      canMove: false,
    },
    {
      state: 'owed',
      name: 'Kartu pribadi',
      type: 'credit_card',
      opening: 474_500,
      spent: 25_500,
      title: 'Kartu pribadi masih terutang Rp\u00a0500.000',
      text: 'Lunasi dulu, baru dompet ini bisa diarsipkan.',
      canMove: false,
    },
    {
      state: 'overpaid',
      name: 'Kartu pribadi',
      type: 'credit_card',
      opening: -75_500,
      spent: 25_500,
      title: 'Kartu pribadi lebih bayar Rp\u00a050.000',
      text: 'Jadikan Rp\u00a00 dulu, baru dompet ini bisa diarsipkan.',
      canMove: true,
    },
  ] as const)(
    'PRD 2.1: tells how to empty a wallet that is $state',
    async ({ name, type, opening, spent, title, text, canMove }) => {
      await fixtures.addWallet('other', opening, { name, type });
      await saveRecord(context, fixtures.expense({ walletId: 'other', amount: rupiah(spent) }));
      await openForm('other');
      await press('Arsipkan dompet');
      expect(await screen.findByText(title)).toBeOnTheScreen();
      expect(screen.getByText(text)).toBeOnTheScreen();
      expect(screen.queryAllByRole('button', { name: 'Pindahkan lewat transfer' })).toHaveLength(
        canMove ? 1 : 0,
      );
      expect(await button('Sesuaikan saldo')).toBeOnTheScreen();
      expect(await names()).toEqual([name]);
    },
  );

  it('CAT-2: a failed archive keeps the wallet and can try again', async () => {
    await fixtures.addWallet('Tunai', 0);
    await openForm('Tunai');
    await press('Arsipkan dompet');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Arsipkan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(await names()).toEqual(['Tunai']);
    await press('Coba lagi');
    await expectList();
    expect(await names()).toEqual([]);
  });
});

describe('activation of a wallet', () => {
  it('PRD 2.1: puts the wallet back in the list and in the choices', async () => {
    await addFour();
    await archiveWallet(context, 'Uang harian');
    await show();
    await press('Diarsipkan, 1 dompet');
    expect(
      await screen.findByText('Tidak muncul di daftar dan pilihan dompet. Catatan lama tetap ada.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Uang harian, Uang tunai · Rp\u00a00')).toBeOnTheScreen();
    await press('Aktifkan Uang harian lagi');
    await expectList();
    expect(await screen.findByText('4 dompet')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Diarsipkan/ })).toBeNull();
    await testRouter.push('/picker');
    await fireEvent.press(await screen.findByRole('radio', { name: /^Uang harian/ }));
    expect(screen.getByRole('radio', { name: /^Uang harian/ })).toBeChecked();
  });

  it('UMUM-3: an empty archive gives the way back', async () => {
    await show();
    await testRouter.push('/wallets/archived');
    expect(await screen.findByText('Belum ada dompet diarsipkan')).toBeOnTheScreen();
    await press('Kembali ke Dompet');
    await expectList();
  });
});
