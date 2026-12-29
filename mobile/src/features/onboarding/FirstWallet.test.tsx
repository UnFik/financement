import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { openData } from '@/data/openData';
import { getIntroduction } from '@/data/settings/introduction';
import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import '@/test/signals';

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

describe('Introduction, first wallet and skip', () => {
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

  it.each(['/onboarding', '/onboarding/privacy', '/onboarding/wallet'] as const)(
    'decision 54: "Lewati" on %s makes one wallet "Tunai" with Rp 0',
    async (path) => {
      const context = await createTestData();
      await start(context);
      await screen.findByRole('button', { name: 'Mulai' });
      if (path !== '/onboarding') await testRouter.push(path);
      await press('Lewati');
      await expectHome();
      expect(await listWallets(context)).toMatchObject([
        { name: 'Tunai', type: 'cash', balance: rupiah(0), openingDate: '2026-12-21' },
      ]);
    },
  );

  it('decision 54: "Lewati" does not use the input of page 3', async () => {
    const context = await createTestData();
    await openWallet(context);
    await press('Rekening bank');
    await press('Saldo awal, Rp\u00a00');
    await press('5');
    await press('Simpan');
    await enterName('Uang harian');
    await press('Lewati');
    await expectHome();
    expect(await listWallets(context)).toMatchObject([
      { name: 'Tunai', type: 'cash', balance: rupiah(0) },
    ]);
  });

  it('CAT-8: two fast taps on "Lewati" make one wallet', async () => {
    const context = await createTestData();
    await start(context);
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => {
      finish = resolve;
    });
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write(work);
    });
    await press('Lewati');
    await press('Lewati');
    await act(async () => finish());
    await expectHome();
    expect(await listWallets(context)).toHaveLength(1);
  });

  it('shows the error page after a failed "Lewati" and tries again', async () => {
    const context = await createTestData();
    await start(context);
    await screen.findByRole('button', { name: 'Lewati' });
    jest.spyOn(console, 'error').mockImplementation();
    const write = jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Lewati');
    expect(await screen.findByText('Halaman belum bisa dibuka')).toBeOnTheScreen();
    write.mockRestore();
    await press('Coba lagi');
    await press('Lewati');
    await expectHome();
    expect(await listWallets(context)).toHaveLength(1);
  });
});
