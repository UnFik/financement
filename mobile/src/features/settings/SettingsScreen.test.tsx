import { fireEvent } from '@testing-library/react-native';
import { usePathname } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import type { PropsWithChildren } from 'react';
import { Text } from 'react-native';
import { addBuiltInCategories } from '@/data/categories/categoryRepository';
import { saveRoutine } from '@/data/routines/routines';
import { completeIntroduction } from '@/data/settings/introduction';
import { rupiah } from '@/domain/money';
import { DataProvider } from '@/hooks/DataProvider';
import { createQueryClient } from '@/hooks/queryClient';
import { createBudgetFixtures } from '@/test/budgetFixtures';
import { createTestData, type TestData } from '@/test/createTestData';
import { SettingsScreen } from './SettingsScreen';

const Page = () => <Text>{usePathname()}</Text>;
const row = (name: string | RegExp) => screen.findByRole('button', { name });

async function show({
  isEncrypted = true,
  context,
}: { isEncrypted?: boolean; context?: TestData } = {}) {
  context ??= await createTestData();
  await addBuiltInCategories(context);
  const client = createQueryClient(Infinity);
  const wrapper = ({ children }: PropsWithChildren) => (
    <DataProvider context={context} client={client} isEncrypted={isEncrypted}>
      {children}
    </DataProvider>
  );
  await renderRouter(
    {
      settings: SettingsScreen,
      'later/[part]': Page,
      notifications: Page,
      'start-day': Page,
      'categories/index': Page,
      'account/sign-in': Page,
      'routines/index': Page,
    },
    { initialUrl: '/settings', wrapper },
  );
}

describe('SettingsScreen', () => {
  it('UMUM-7: "Kategori" shows the number of active categories and opens the page', async () => {
    await show();
    await fireEvent.press(await row('Kategori, 13 aktif'));
    expect(screen).toHavePathname('/categories');
  });

  it.each([
    ['Impor transaksi', 'import'],
    ['Fitur AI', 'aiFeatures'],
    ['Simpan foto struk', 'receiptPhotos'],
    ['Keamanan', 'security'],
    ['Tentang data', 'dataInfo'],
  ])('UMUM-3, UMUM-7: "%s" is of a later stage and opens its page', async (name, part) => {
    await show();
    await fireEvent.press(await row(`${name}, Tahap berikutnya`));
    expect(screen).toHavePathname(`/later/${part}`);
    await testRouter.back('/settings');
  });

  it('UMUM-7: "Notifikasi" shows no state on a phone without reminders and opens the real page', async () => {
    await show();
    await fireEvent.press(await row('Notifikasi'));
    expect(screen).toHavePathname('/notifications');
  });

  it('TGL-5: "Awal bulan" shows the day 1 and opens its page', async () => {
    await show();
    await fireEvent.press(await row('Awal bulan, Tanggal 1'));
    expect(screen).toHavePathname('/start-day');
  });

  it('UMUM-7: "Transaksi rutin" shows no number and opens the real page', async () => {
    await show();
    await fireEvent.press(await row('Transaksi rutin'));
    expect(screen).toHavePathname('/routines');
  });

  it('UMUM-3: "Transaksi rutin" counts the periods that wait', async () => {
    const { data, category } = await createBudgetFixtures();
    await completeIntroduction(data, {
      id: 'main',
      name: 'Rekening Utama',
      type: 'bank',
      shownOpeningBalance: rupiah(0),
      openingDate: '2026-09-01',
    });
    data.setNow('2026-10-01T09:00:00+07:00');
    await saveRoutine(data, {
      id: 'salary',
      type: 'income',
      name: 'Gaji',
      amount: rupiah(5_000_000),
      day: 25,
      categoryId: category('salary'),
      walletId: 'main',
      toWalletId: null,
    });
    data.setNow('2026-11-25T09:00:00+07:00');
    await show({ context: data });

    expect(await row('Transaksi rutin, 2 menunggu konfirmasi')).toBeOnTheScreen();
  });

  it('UMUM-3: shows no account and no false state', async () => {
    await show();
    await row('Kategori, 13 aktif');
    for (const text of [/@/, /Sinkronisasi/, /menunggu konfirmasi/, /Tanggal 25/, /Diizinkan/]) {
      expect(screen.queryByText(text)).toBeNull();
    }
    await fireEvent.press(await row('Belum ada akun, Data hanya ada di HP ini'));
    expect(screen).toHavePathname('/account/sign-in');
  });

  it.each([true, false])('shows the test notice when the data is encrypted: %s', async (is) => {
    await show({ isEncrypted: is });
    await row('Kategori, 13 aktif');
    const notice = screen.queryByText(/^Versi uji\. Data belum dienkripsi/);
    if (is) expect(notice).toBeNull();
    else expect(notice).toBeOnTheScreen();
  });
});
