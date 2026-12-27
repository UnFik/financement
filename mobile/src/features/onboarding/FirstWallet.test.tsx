import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { openData } from '@/data/openData';
import { getIntroduction } from '@/data/settings/introduction';
import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';

jest.mock('@/data/openData', () => ({ openData: jest.fn(), startNewData: jest.fn() }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@/hooks/queryClient', () => {
  const { createQueryClient } = jest.requireActual('@/hooks/queryClient');
  return { createQueryClient: () => createQueryClient(Infinity) };
});

async function start(context: TestData, initialUrl = '/') {
  jest.mocked(openData).mockResolvedValue({ context, isEncrypted: true });
  await renderRouter('./src/app', { initialUrl });
}

const openWallet = async (context: TestData) => {
  await start(context);
  await press('Mulai');
  await press('Lanjut');
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const enterName = (name: string) =>
  fireEvent.changeText(screen.getByLabelText('Nama dompet'), name);
const expectHome = () => waitFor(() => expect(screen).toHavePathname('/'));

describe('Introduction, first wallet', () => {
  it('UMUM-2: makes the wallet, opens Beranda and does not come again', async () => {
    const context = await createTestData();
    await openWallet(context);
    expect(screen.getByRole('header', { name: 'Dompet pertama' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Langkah 3 dari 3')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tunai' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Tanggal saldo, 21 Des 2026' })).toBeOnTheScreen();
    await press('Saldo awal, Rp\u00a00');
    await press('5');
    await press('0');
    await press('0');
    await press('000');
    await press('Simpan');
    await enterName('Uang harian');
    await press('Mulai mencatat');
    await expectHome();
    expect(await listWallets(context)).toMatchObject([
      {
        name: 'Uang harian',
        type: 'cash',
        balance: rupiah(500_000),
        openingDate: '2026-12-21',
      },
    ]);
    await screen.unmount();
    await start(context);
    await expectHome();
  });

  it('PRD 2.1: accepts Rp 0', async () => {
    const context = await createTestData();
    await openWallet(context);
    await enterName('Uang harian');
    await press('Mulai mencatat');
    await expectHome();
    expect(await listWallets(context)).toMatchObject([{ balance: rupiah(0) }]);
  });

  it('shows the error of an empty name and keeps the page', async () => {
    const context = await createTestData();
    await openWallet(context);
    await press('Mulai mencatat');
    expect(await screen.findByText('Isi nama dompet dulu, misalnya Uang harian')).toBeOnTheScreen();
    expect(screen).toHavePathname('/onboarding/wallet');
    await enterName('Uang harian');
    expect(screen.queryByText('Isi nama dompet dulu, misalnya Uang harian')).toBeNull();
    expect(await getIntroduction(context)).toMatchObject({ isComplete: false });
  });

  it('UMUM-4: keeps the input after a failed save and saves on the next try', async () => {
    const context = await createTestData();
    await openWallet(context);
    await enterName('Uang harian');
    const write = jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Mulai mencatat');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Nama dompet', { includeHiddenElements: true }),
    ).toHaveDisplayValue('Uang harian');
    write.mockRestore();
    await press('Coba lagi');
    await expectHome();
    expect(await listWallets(context)).toHaveLength(1);
  });
});
