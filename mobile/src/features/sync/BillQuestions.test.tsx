import { Dimensions } from 'react-native';
import { changeBill, changeBillDue, skipBillDue } from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { routineRecordId } from '@/data/routines/ids';
import { changeRoutineSchedule, skipRoutinePeriod } from '@/data/routines/routines';
import { checkAccount } from '@/data/server/accountRepository';
import { listBillQuestions } from '@/data/sync/billQuestions';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { billIds, billPair, categoryIds, internet, pay, salaryOf } from '@/test/sync/bills';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { balanceOf } from '@/test/sync/questions';
import { heading, openSync, press, screen, shows, waitFor } from '@/test/syncPages';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const december = '2026-12' as MonthKey;
const first19 = '11111111-1111-4111-8111-111111111111';
const second19 = '22222222-2222-4222-8222-222222222222';
const electricityDue = { billId: billIds.electricity, key: december };
const salaryDue = { routineId: billIds.salary, key: december };

const setTextSize = (fontScale: number) =>
  Dimensions.set({
    window: { ...Dimensions.get('window'), fontScale },
    screen: { ...Dimensions.get('screen'), fontScale },
  });

beforeEach(() => setTextSize(1));

async function openList(phone: Phone) {
  await checkAccount(phone.context);
  await openSync(phone);
}

async function openRow(phone: Phone, row: RegExp) {
  await openList(phone);
  await heading('1 data perlu dipilih');
  await press(row);
}

async function answered(phone: Phone) {
  await heading('Semua sudah tersinkron');
  expect(await listBillQuestions(phone.context)).toEqual([]);
}

const liveRecords = async ({ context }: Phone) =>
  (
    await context.database.all<{ id: string }>(
      'SELECT id FROM records WHERE deleted_at IS NULL ORDER BY id',
    )
  ).map(({ id }) => id);

async function twoAmounts() {
  const { first, second } = await billPair(team, [internet]);
  const change = (phone: Phone, amount: number) =>
    changeBill(
      phone.context,
      {
        billId: billIds.internet,
        key: december,
        name: 'Internet',
        isChanging: false,
        amount: rupiah(amount),
        budget: { type: 'existing', categoryId: categoryIds.internet },
        addsToLimit: false,
        reminder: 1,
        schedule: { kind: 'monthly', day: 25 },
        payments: null,
      },
      builtInIcons,
    );
  await change(first, 375_000);
  await change(second, 400_000);
  await mustSync(second, first, second);
  return { first, second };
}

async function paidTwice() {
  const { first, second, wallet } = await billPair(team);
  await pay(first, wallet, { recordId: first19 });
  await pay(second, wallet, { recordId: second19 });
  await mustSync(second, first, second);
  return { first, second, wallet };
}

async function paidAndSkipped() {
  const { first, second, wallet } = await billPair(team);
  await pay(first, wallet, { recordId: first19 });
  await skipBillDue(second.context, electricityDue);
  await mustSync(first, second, first);
  return { first, second };
}

async function confirmedAndSkipped() {
  const { first, second } = await billPair(team, []);
  await confirmRoutinePeriod(first.context, { ...salaryDue, amount: rupiah(5_000_000) });
  await skipRoutinePeriod(second.context, salaryDue);
  await mustSync(first, second, first);
  return { first, second };
}

it('bill-sync "Two amounts": marks the bill and uses the selected version', async () => {
  const { first } = await twoAmounts();
  await openRow(first, /^Internet, Tagihan, 2 versi, Pilih$/);
  await heading('Mana yang benar?');
  await shows(
    'Internet Rp 350.000 diubah di dua HP saat tanpa internet. Keduanya untuk 25 Des dan seterusnya.',
  );
  await shows('Sampai kamu memilih, semua HP memakai Rp 400.000.');
  expect(
    screen.getByLabelText(/^HP ini, Mulai 25 Des, Rp 375\.000, .*Belum dipakai$/),
  ).toBeOnTheScreen();
  expect(
    screen.getByLabelText(/^HP lain, Mulai 25 Des, Rp 400\.000, .*Dipakai sekarang$/),
  ).toBeOnTheScreen();
  await press('Pakai Rp 375.000 dari HP ini');
  await answered(first);
  const terms = await first.context.database.first<{ terms: string }>('SELECT terms FROM bills');
  expect(terms!.terms).toContain('375000');
});

it('bill-sync "Two amounts", text size 200%: shows the versions as blocks', async () => {
  setTextSize(2);
  const { first } = await twoAmounts();
  await openRow(first, /^Internet, /);
  await heading('Mana yang benar?');
  expect(
    screen.getByLabelText(/^HP ini, diubah .+, Rp 375\.000, belum dipakai$/),
  ).toBeOnTheScreen();
  expect(
    screen.getByLabelText(/^HP lain, diubah .+, Rp 400\.000, dipakai sekarang$/),
  ).toBeOnTheScreen();
});

it('bill-sync "Two versions of one schedule": asks which one is correct', async () => {
  const { first, second, wallet } = await billPair(team, []);
  const change = (phone: Phone, amount: number) =>
    changeRoutineSchedule(phone.context, {
      ...salaryOf(phone, wallet),
      routineId: billIds.salary,
      amount: rupiah(amount),
    });
  await change(first, 5_250_000);
  await change(second, 5_500_000);
  await mustSync(second, first, second);
  await openRow(first, /^Gaji, Transaksi rutin, 2 versi, Pilih$/);
  await heading('Mana yang benar?');
  await shows(
    'Gaji Rp 5.000.000 diubah di dua HP saat tanpa internet. Keduanya untuk 25 Jan dan seterusnya.',
  );
  await shows('Sampai kamu memilih, semua HP memakai Rp 5.500.000.');
  await press('Pakai Rp 5.250.000 dari HP ini');
  await answered(first);
});

it('bill-sync "The same bill", "Select one": marks the bill page and opens the question', async () => {
  const { first, second, wallet } = await paidTwice();
  const mark = 'Dibayar di dua HP. Pilih pembayaran yang dipakai.';
  await checkAccount(first.context);
  await openSync(first, `/bills/${billIds.electricity}`);
  await shows(mark);
  expect(await balanceOf(first, wallet)).toBe(4_515_000);
  expect(await balanceOf(second, wallet)).toBe(4_515_000);
  await press('Pilih pembayaran');
  await heading('Pembayaran mana yang dipakai?');
  await press('Pakai dari HP ini');
  await heading('Listrik');
  await shows('Pembayaran dipilih');
  await shows('Yang lain ada di Tempat sampah.');
  await waitFor(() => expect(screen.queryByText(mark)).toBeNull());
  expect(screen.queryByRole('button', { name: 'Pilih pembayaran' })).toBeNull();
  expect(await liveRecords(first)).toEqual([first19]);
  await mustSync(first, second);
  expect(await balanceOf(first, wallet)).toBe(4_515_000);
  expect(await balanceOf(second, wallet)).toBe(4_515_000);
  expect(await listBillQuestions(second.context)).toEqual([]);
  await press('Tutup');
  expect(screen.queryByText('Pembayaran dipilih')).toBeNull();
});

it('bill-sync "The same bill", "Select one": keeps the selected payment', async () => {
  const { first } = await paidTwice();
  await openRow(first, /^Listrik, Dibayar dua kali, 19 Des, Pilih$/);
  await heading('Pembayaran mana yang dipakai?');
  await shows(
    'Listrik 19 Des dibayar di dua HP saat tanpa internet. Hanya satu yang dihitung. Yang lain pindah ke Tempat sampah.',
  );
  await shows('Sekarang saldo hanya berkurang Rp 485.000, bukan dua kali.');
  expect(
    screen.getByLabelText(/^HP ini, Pembayaran, Rp 485\.000, .*Belum dipakai$/),
  ).toBeOnTheScreen();
  await press('Pakai dari HP ini');
  await answered(first);
  expect(await liveRecords(first)).toEqual([first19]);
});

it.each([
  ['Ya, pakai pembayaran', [first19]],
  ['Tidak, lewati', []],
])('bill-sync "Pay and skip": %s', async (button, records) => {
  const { first, second } = await paidAndSkipped();
  await openRow(second, /^Listrik, Dibayar dan dilewati, 19 Des, Pilih$/);
  await heading('Listrik 19 Des dibayar?');
  expect(screen.getByLabelText(/^HP ini, Listrik, Dilewati, .*Belum dipakai$/)).toBeOnTheScreen();
  expect(
    screen.getByLabelText(/^HP lain, Listrik, Rp 485\.000, .*Dipakai sekarang$/),
  ).toBeOnTheScreen();
  await shows('Catatan Rp 485.000 tidak akan hilang sebelum kamu memilih.');
  await press(button);
  await answered(second);
  expect(await liveRecords(second)).toEqual(records);
  await mustSync(second, first);
  expect(await liveRecords(first)).toEqual(records);
});

it.each([
  ['Ya, pakai catatannya', true],
  ['Tidak, lewati', false],
])('bill-sync "Confirm and skip": %s', async (button, isRecorded) => {
  const { second } = await confirmedAndSkipped();
  await openRow(second, /^Gaji, Dicatat dan dilewati, 25 Des, Pilih$/);
  await heading('Gaji 25 Des sudah masuk?');
  expect(screen.getByLabelText(/^HP ini, Gaji, Dilewati, .*Belum dipakai$/)).toBeOnTheScreen();
  expect(
    screen.getByLabelText(/^HP lain, Gaji, Rp 5\.000\.000, .*Dipakai sekarang$/),
  ).toBeOnTheScreen();
  await press(button);
  await answered(second);
  expect(await liveRecords(second)).toEqual(
    isRecorded ? [routineRecordId(billIds.salary, december)] : [],
  );
});

it('bill-sync "Two different amounts": asks for the salary', async () => {
  const { first, second } = await billPair(team, []);
  await confirmRoutinePeriod(first.context, { ...salaryDue, amount: rupiah(4_750_000) });
  await confirmRoutinePeriod(second.context, { ...salaryDue, amount: rupiah(5_000_000) });
  await mustSync(second, first, second);
  await openList(first);
  await heading('1 catatan perlu dipilih');
  await press(/^Gaji, Pemasukan 25 Des, 2 nominal, Pilih$/);
  await heading('Gajinya berapa?');
  await shows(
    'Gaji 25 Des dicatat di dua HP dengan nominal berbeda saat tanpa internet. Hanya satu yang dihitung.',
  );
  await shows('Sampai kamu memilih, saldo memakai Rp 5.000.000.');
  await press('Pakai Rp 4.750.000 dari HP ini');
  await heading('Semua sudah tersinkron');
  await waitFor(() => expect(screen.queryByText(/perlu dipilih/)).toBeNull());
});

it('asks about two changes of one due date', async () => {
  const { first, second } = await billPair(team, [internet]);
  const change = (phone: Phone, amount: number) =>
    changeBillDue(
      phone.context,
      {
        billId: billIds.internet,
        key: december,
        name: 'Internet',
        date: parseLocalDate('2026-12-25'),
        amount: rupiah(amount),
        budget: { type: 'existing', categoryId: categoryIds.internet },
        addsToLimit: false,
        reminder: 1,
      },
      builtInIcons,
    );
  await change(first, 375_000);
  await change(second, 400_000);
  await mustSync(second, first, second);
  await openRow(first, /^Internet, Tagihan, 2 versi, Pilih$/);
  await shows('Internet 25 Des diubah di dua HP saat tanpa internet.');
  await press('Pakai Rp 375.000 dari HP ini');
  await answered(first);
});

it('counts the questions of the bills with the number on "Sinkronisasi"', async () => {
  const { first, second, wallet } = await billPair(team);
  await pay(first, wallet, { recordId: first19 });
  await pay(second, wallet, { recordId: second19 });
  await confirmRoutinePeriod(first.context, { ...salaryDue, amount: rupiah(5_000_000) });
  await skipRoutinePeriod(second.context, salaryDue);
  await mustSync(second, first, second);
  await openList(first);
  await heading('2 data perlu dipilih');
  await shows('Diubah di lebih dari satu HP saat tanpa internet. Semua versinya masih tersimpan.');
});
