import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';
import { AppState, Linking, PermissionsAndroid, type AppStateStatus } from 'react-native';
import { listBills, saveBill } from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { completeIntroduction } from '@/data/settings/introduction';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { findRowsThatCannotWrap } from '@/test/rowWrap';
import { findAccessProblems } from '@/test/screenAccess';
import { choose, enterText, expectPath, pressKeys, startApp } from '@/test/startApp';

const mockPhone = { isAllowed: true, plan: [] as readonly unknown[] };

jest.mock('@/data/reminders/nativeModule', () => ({
  isAvailable: true,
  isAllowed: async () => mockPhone.isAllowed,
  plannedIds: async () => [],
  setPlan: async (plan: readonly unknown[]) => {
    mockPhone.plan = plan;
  },
}));

const listeners = new Set<(state: AppStateStatus) => void>();

beforeEach(() => {
  mockPhone.isAllowed = true;
  mockPhone.plan = [];
  listeners.clear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) } as never;
  });
});

const openTheAppAgain = () => act(async () => listeners.forEach((listener) => listener('active')));
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const press = async (name: string | RegExp) => fireEvent.press(await button(name));
const reminderSwitch = (name: string) => screen.findByRole('switch', { name });

async function addBill(context: TestData, id: string, name: string, day: number) {
  await saveBill(
    context,
    {
      id,
      name,
      isChanging: false,
      amount: rupiah(350_000),
      budget: { type: 'none' },
      addsToLimit: false,
      reminder: 3,
      schedule: { kind: 'monthly', day },
      payments: null,
    },
    builtInIcons,
  );
}

async function createData() {
  const context = await createTestData();
  await completeIntroduction(context, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(1_000_000),
    openingDate: '2026-12-01',
  });
  return context;
}

async function withTwoBills() {
  const context = await createData();
  context.setNow('2026-12-21T08:00:00+07:00');
  await addBill(context, 'internet', 'Internet', 25);
  await addBill(context, 'motor', 'Cicilan motor', 31);
  return context;
}

it('TAG-5: turns "Tagihan" off and on with "Simpan", and the bills keep their choices', async () => {
  const context = await withTwoBills();
  const bills = await listBills(context);
  await startApp(context, '/settings');
  await press('Notifikasi, Diizinkan');
  await screen.findByRole('header', { name: 'Notifikasi' });
  expect(screen.queryByText('Bagian ini dibuat di tahap berikutnya')).toBeNull();
  expect(mockPhone.plan.length).toBeGreaterThan(0);

  await fireEvent.press(await reminderSwitch('Tagihan, Aktif'));
  expect(await reminderSwitch('Tagihan, Nonaktif')).not.toBeChecked();
  expect(
    screen.getByText('Tidak ada pengingat. Pilihan di setiap tagihan tetap tersimpan.'),
  ).toBeOnTheScreen();
  await press('Simpan');
  await button('Notifikasi, Diizinkan');
  await screen.findByRole('button', { name: /^Kategori/ });
  expect(mockPhone.plan).toEqual([]);
  await expect(listBills(context)).resolves.toEqual(bills);

  await press('Notifikasi, Diizinkan');
  await fireEvent.press(await reminderSwitch('Tagihan, Nonaktif'));
  expect(await reminderSwitch('Tagihan, Aktif')).toBeChecked();
  await press('Simpan');
  await button('Notifikasi, Diizinkan');
  await screen.findByRole('button', { name: /^Kategori/ });
  expect(mockPhone.plan.length).toBeGreaterThan(0);
  await expect(listBills(context)).resolves.toEqual(bills);
});

it('TAG-9, UMUM-3: shows the example of the locked screen and no shared wallet', async () => {
  const context = await withTwoBills();
  await startApp(context, '/notifications');
  expect(await screen.findByText('Nominal tidak ditampilkan di layar terkunci.')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Contoh di layar terkunci' })).toBeOnTheScreen();
  expect(screen.getByText('Senin, 21 Desember')).toBeOnTheScreen();
  expect(screen.getByText('Pengingat tagihan')).toBeOnTheScreen();
  expect(screen.getByText('Ada tagihan yang akan jatuh tempo.')).toBeOnTheScreen();
  expect(screen.queryByText(/Belanja Rumah|Rp|350/)).toBeNull();
  expect(screen.queryByText('Notifikasi mati')).toBeNull();
  expect([...findAccessProblems(), ...findRowsThatCannotWrap()]).toEqual([]);
});

it('UMUM-3: "Notifikasi" follows the permission of the phone', async () => {
  await startApp(await withTwoBills(), '/settings');
  await button('Notifikasi, Diizinkan');

  mockPhone.isAllowed = false;
  await openTheAppAgain();
  expect(await button('Notifikasi, Tidak diizinkan')).toBeOnTheScreen();
});

it('TAG-5: without the permission, the page says it and opens the settings of the phone', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  mockPhone.isAllowed = false;
  await startApp(await withTwoBills(), '/notifications');

  expect(await screen.findByText('Notifikasi mati')).toBeOnTheScreen();
  expect(
    screen.getByText('Pengingat tidak akan muncul. Aktifkan lewat pengaturan HP.'),
  ).toBeOnTheScreen();
  expect(await reminderSwitch('Tagihan, Menunggu izin dari HP')).toBeChecked();
  expect(screen.queryByRole('button', { name: 'Simpan' })).toBeNull();
  expect([...findAccessProblems(), ...findRowsThatCannotWrap()]).toEqual([]);
  await press('Buka pengaturan HP');
  expect(openSettings).toHaveBeenCalledTimes(1);

  await fireEvent.press(await reminderSwitch('Tagihan, Menunggu izin dari HP'));
  expect(await button('Simpan')).toBeOnTheScreen();
});

it('TAG-5: "Tagihan" stays complete without the permission, and the notice goes away with it', async () => {
  mockPhone.isAllowed = false;
  const context = await createData();
  context.setNow('2026-12-01T08:00:00+07:00');
  await addBill(context, 'electricity', 'Listrik', 19);
  await addBill(context, 'internet', 'Internet', 25);
  await addBill(context, 'motor', 'Cicilan motor', 31);
  context.setNow('2026-12-21T08:00:00+07:00');
  await startApp(context, '/bills');

  expect(await screen.findByText('Notifikasi mati')).toBeOnTheScreen();
  expect(
    screen.getByText('Pengingat tidak akan muncul. Aktifkan lewat pengaturan HP.'),
  ).toBeOnTheScreen();
  for (const name of [
    'Listrik, Terlambat 2 hari · 19 Des, Rp 350.000',
    'Internet, 25 Des · Langganan bulanan, Rp 350.000',
    'Cicilan motor, 31 Des · Langganan bulanan, Rp 350.000',
  ]) {
    expect(screen.getByRole('button', { name })).toBeOnTheScreen();
  }

  mockPhone.isAllowed = true;
  await openTheAppAgain();
  await waitFor(() => expect(screen.queryByText('Notifikasi mati')).toBeNull());
  expect(mockPhone.plan.length).toBeGreaterThan(0);

  mockPhone.isAllowed = false;
  await openTheAppAgain();
  expect(await screen.findByText('Notifikasi mati')).toBeOnTheScreen();
});

it.each(['granted', 'denied'] as const)(
  'TAG-9: asks only after the first bill with a reminder is saved, and keeps it when "%s"',
  async (answer) => {
    mockPhone.isAllowed = false;
    const context = await createData();
    const request = jest.spyOn(PermissionsAndroid, 'request').mockImplementation(async () => {
      expect((await listBills(context)).bills).toHaveLength(1);
      return answer;
    });
    request.mockClear();
    await startApp(context, '/records/new');
    await pressKeys('1', '8', '000');
    await enterText('Nama', 'Kopi');
    await press('Kategori, Pilih kategori');
    await choose(/^Makan & Minum/);
    await press('Simpan');
    await expectPath(/saved$/);
    await act(async () => router.navigate('/bills/new'));
    await press('Nominal, Tetap · Rp 0');
    await pressKeys('3', '5', '0', '000', 'Simpan');
    await enterText('Nama', 'Internet');
    expect(request).not.toHaveBeenCalled();

    await press('Simpan');
    await button(/^Internet/);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
    expect((await listBills(context)).bills).toHaveLength(1);
  },
);
