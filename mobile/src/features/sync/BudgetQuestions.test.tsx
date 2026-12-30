import { heading, openSync, press, screen, shows, waitFor } from '@/test/syncPages';
import { Dimensions } from 'react-native';
import { fireEvent, within } from '@testing-library/react-native';
import { deleteRecord } from '@/data/records/trash';
import { checkAccount } from '@/data/server/accountRepository';
import { saveRefund } from '@/data/records/refunds';
import { saveStartDay } from '@/data/budgets/startDay';
import { saveLimit } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { mergeRecords } from '@/data/sync/join';
import { rupiah } from '@/domain/money';
import { expectPath } from '@/test/startApp';
import { topPage } from '@/test/topPage';
import {
  budgetPair,
  categoryOf,
  decisionsOf,
  limitsOf,
  move,
  removeLimit,
  setLimit,
  spendIn,
  syncInOrder,
} from '@/test/sync/budgets';
import { createPhone, mustSync, startSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const usualWindow = Dimensions.get('window');
const setTextSize = (fontScale: number) =>
  Dimensions.set({ window: { ...usualWindow, fontScale } });

beforeEach(() => setTextSize(1));

async function open(phone: Phone, url?: string) {
  await checkAccount(phone.context);
  await openSync(phone, url);
}

const card = (name: RegExp) =>
  waitFor(() => within(topPage()).getByLabelText(name), { timeout: 8_000 });

async function openRow(name: RegExp) {
  await press(name);
}

async function answered() {
  await expectPath(/^\/account\/sync$/);
  await waitFor(() => expect(screen.queryByRole('button', { name: /, Pilih$/ })).toBeNull(), {
    timeout: 8_000,
  });
}

async function refundFrom(phone: Phone, expenseId: string, amount: number) {
  await saveRefund(phone.context, {
    id: phone.context.newId(),
    expenseId,
    categoryId: categoryOf(phone, 'fun'),
    amount: rupiah(amount),
    date: '2026-12-21' as never,
  });
}

async function phonesOfThree() {
  const phones = await budgetPair(team);
  const third = await createPhone('HP C');
  await team.join(third, phones.credentials, phones.code);
  await mustSync(third, phones.first, phones.second);
  return { ...phones, third };
}

const at = (day: string, ...phones: readonly Phone[]) => {
  for (const phone of phones) phone.context.setNow(`${day}T10:00:00+07:00`);
};

async function nextLimit(phone: Phone, amount: number) {
  const { next } = await getPeriodBudgets(phone.context);
  await saveLimit(phone.context, {
    categoryId: categoryOf(phone, 'fun'),
    periodStart: next.start,
    amount: rupiah(amount),
  });
}

async function joined(
  onAccount: (phone: Phone) => Promise<unknown>,
  onPhone: (phone: Phone) => Promise<unknown>,
) {
  const first = await createPhone('HP A');
  await onAccount(first);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);
  const second = await createPhone('HP B');
  await onPhone(second);
  await team.join(second, credentials, code);
  await mustSync(second);
  await mergeRecords(second.context);
  await mustSync(second, first, second);
  return { first, second };
}

async function phonesWithExpense() {
  const phones = await budgetPair(team);
  const expense = await spendIn(phones.first, phones.wallet, 'fun', 100_000);
  await mustSync(phones.first, phones.second);
  return { ...phones, expense };
}

describe('the decision for moves of one phone and another phone', () => {
  it.each([
    ['Pakai dari Hiburan dan Transportasi', 2_780_000],
    ['Pakai dari Belanja Harian', 2_680_000],
  ])('SINK-5: two phones, three moves, %s', async (button, food) => {
    const { first, second, wallet } = await budgetPair(team);
    await move(first, 'fun', 180_000);
    await spendIn(first, wallet, 'food', 100_000);
    await move(first, 'travel', 100_000);
    await move(second, 'shop', 180_000);
    await syncInOrder(first, second);

    await open(second);
    await openRow(/^Pindah batas, /);
    await shows(/ditutup di dua HP saat tanpa internet/);
    expect(screen.getAllByText('Dipakai sekarang')).toHaveLength(1);
    await press(button);
    await answered();
    expect((await limitsOf(second)).food).toBe(food);
  });
});

describe('the decision for a limit', () => {
  it('SINK-5: two different amounts', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    await open(first);
    await heading('1 data perlu dipilih');
    await openRow(/^Makan & Minum, Batas anggaran, 2 jumlah, Pilih$/);
    await heading('Mana yang benar?');
    await shows('Sampai kamu memilih, semua HP memakai Rp 2.300.000.');
    screen.getByRole('button', { name: 'Pakai Rp 2.300.000 dari HP lain' });
    await press('Pakai Rp 3.000.000 dari HP ini');
    await answered();
    expect((await limitsOf(first)).food).toBe(3_000_000);
  });

  it('SINK-5: two different amounts show the amount before and the times', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    await open(first);
    await openRow(/^Makan & Minum, Batas anggaran, /);
    await shows(/Sebelumnya Rp 2\.500\.000, lalu diubah di dua HP saat tanpa internet\.$/);
    expect(screen.getAllByText(/^Diubah .*\d\d\.\d\d$/)).toHaveLength(2);
  });

  it('SINK-5: two different amounts have a mark on the budget card', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    await open(first, '/budgets');
    await press(/^Makan & Minum, .*Perlu dipilih/);
    await heading('Mana yang benar?');
    await press('Pakai Rp 3.000.000 dari HP ini');
    await expectPath(/^\/budgets$/);
    await shows('Batas dipilih');
    await shows('Makan & Minum Rp 3.000.000');
    expect(screen.queryByRole('button', { name: /Perlu dipilih/ })).toBeNull();
  });

  it('SINK-5: three different amounts', async () => {
    const { first, second, third } = await phonesOfThree();
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await setLimit(third, 'food', 2_700_000);
    await mustSync(second, third, first);

    await open(first);
    await openRow(/^Makan & Minum, Batas anggaran, 3 jumlah, Pilih$/);
    await heading('Mana yang benar?');
    await fireEvent.press(await screen.findByRole('radio', { name: /^Rp 2\.700\.000, / }));
    await press('Pakai Rp 2.700.000');
    await answered();
    expect((await limitsOf(first)).food).toBe(2_700_000);
  });

  it('ANG-9: two new limits for one category', async () => {
    const { first, second } = await budgetPair(team, { food: 2_500_000 });
    await setLimit(first, 'fun', 1_000_000);
    await setLimit(second, 'fun', 800_000);
    await syncInOrder(first, second);

    await open(first);
    await openRow(/^Hiburan, Batas anggaran, 2 jumlah, Pilih$/);
    await shows(/ditambah di dua HP saat tanpa internet\. Keduanya tidak dijumlahkan\.$/);
    expect(screen.getAllByText(/^Ditambah .*\d\d\.\d\d$/)).toHaveLength(2);
    await press(/^Pakai Rp 800\.000 dari /);
    await answered();
    expect((await limitsOf(first)).fun).toBe(800_000);
  });

  it.each(['Pertahankan Rp 1.200.000', 'Hapus batas di semua HP'])(
    'SINK-5: a deletion against a change, %s',
    async (button) => {
      const { first, second } = await budgetPair(team);
      await removeLimit(first, 'fun');
      await setLimit(second, 'fun', 1_200_000);
      await syncInOrder(first, second);

      await open(first);
      await openRow(/^Hiburan, Batas, diubah dan dihapus, Pilih$/);
      await heading('Pertahankan batas?');
      await shows(
        'Batas Hiburan Rp 1.000.000 diubah di HP lain dan dihapus di HP ini saat tanpa internet. Transaksi dan saldo tetap ada.',
      );
      screen.getByText('Belum dipakai');
      expect(screen.queryByText('Tidak ada')).toBeNull();
      await press(button);
      await answered();
      expect((await limitsOf(first)).fun).toBe(button.startsWith('Hapus') ? undefined : 1_200_000);
    },
  );

  it('SINK-5: a deletion chosen from the budgets says which limit is gone', async () => {
    const { first, second } = await budgetPair(team);
    await removeLimit(first, 'fun');
    await setLimit(second, 'fun', 1_200_000);
    await syncInOrder(second, first);

    await open(first, '/budgets');
    await press(/^Hiburan, .*Perlu dipilih/);
    await press('Hapus batas di semua HP');
    await expectPath(/^\/budgets$/);
    await shows('Batas dipilih');
    await shows('Hiburan dihapus');
  });

  it('SINK-5: the list of decisions counts a record and a limit', async () => {
    const { first, second, wallet } = await budgetPair(team);
    const id = await first.spend(wallet, 'Kopi', 20_000);
    await mustSync(first, second);
    await first.change(id, 25_000);
    await second.change(id, 30_000);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    await open(first);
    await heading('2 data perlu dipilih');
    screen.getByRole('button', { name: 'Kopi, Catatan, 2 nominal, Pilih' });
    screen.getByRole('button', { name: 'Makan & Minum, Batas anggaran, 2 jumlah, Pilih' });
  });
});

describe('the decision for a limit with large text', () => {
  it('SINK-5: two different amounts in a list', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    setTextSize(2);
    await open(first);
    await openRow(/^Makan & Minum, Batas anggaran, 2 jumlah, Pilih$/);
    await fireEvent.press(
      await screen.findByRole('radio', { name: /^Rp 3\.000\.000, HP ini, .*\d\d\.\d\d$/ }),
    );
    await press('Pakai Rp 3.000.000');
    await answered();
  });
});

describe('the decision for a move', () => {
  it('SINK-5: a move against a change of the source', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await setLimit(second, 'fun', 900_000);
    await syncInOrder(second, first);

    await open(first);
    await openRow(/^Pindah batas, Untuk Makan & Minum, 2 versi, Pilih$/);
    await card(/^Pindah batas, Belum dipakai, .*Hiburan Rp 820\.000/);
    await card(/^Ubah batas, Dipakai sekarang, .*Hiburan Rp 900\.000/);
    await press('Pakai pindah batas');
    await answered();
    expect(await limitsOf(first)).toMatchObject({ food: 2_680_000, fun: 820_000 });
  });

  it('SINK-5: the move arrives before the change of the source', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await setLimit(second, 'fun', 900_000);
    await syncInOrder(first, second);

    await open(first);
    await openRow(/^Pindah batas, /);
    await card(/^Pindah batas, Dipakai sekarang, /);
    await press('Pakai ubah batas');
    await answered();
    expect(await limitsOf(first)).toMatchObject({ food: 2_500_000, fun: 900_000 });
  });

  it('SINK-5: two moves from different sources', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'travel');
    await syncInOrder(second, first);

    await open(first);
    await openRow(/^Pindah batas, Untuk Makan & Minum, 2 sumber, Pilih$/);
    await heading('Dari kategori mana?');
    await shows('Total batas tetap Rp 6.500.000 apa pun pilihanmu.');
    await card(/^Dari Transportasi, Dipakai sekarang, /);
    await press('Pakai dari Hiburan');
    await answered();
    expect(await limitsOf(first)).toMatchObject({
      food: 2_680_000,
      travel: 1_200_000,
      fun: 820_000,
    });
  });

  it('SINK-5: two moves from different sources have a mark on the waiting source', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'travel');
    await syncInOrder(second, first);

    await open(first, '/budgets');
    await waitFor(() => screen.getByRole('button', { name: /^Hiburan, .*Perlu dipilih/ }), {
      timeout: 8_000,
    });
    expect(screen.queryByRole('button', { name: /^Makan & Minum, .*Perlu dipilih/ })).toBeNull();
  });

  it('SINK-5: a move chosen from the budgets says which limit is used', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'travel');
    await syncInOrder(second, first);

    await open(first, '/budgets');
    await press(/^Hiburan, .*Perlu dipilih/);
    await press('Pakai dari Hiburan');
    await expectPath(/^\/budgets$/);
    await shows('Batas dipilih');
    await shows('Hiburan Rp 820.000');
  });

  it('SINK-5: three moves from different sources', async () => {
    const { first, second, third } = await phonesOfThree();
    await move(first, 'fun');
    await move(second, 'travel');
    await move(third, 'shop');
    await mustSync(second, third, first);

    await open(first);
    await heading('1 data perlu dipilih');
    await press('Pindah batas, Untuk Makan & Minum, 3 sumber, Pilih');
    await card(/^Dari Hiburan, [^,]+, HP ini, [^,]*\d\d\.\d\d, /);
    await card(/^Dari Transportasi, /);
    await card(/^Dari Belanja Harian, /);
    await press('Pakai dari Belanja Harian');
    await answered();
    expect(await limitsOf(first)).toMatchObject({
      food: 2_680_000,
      travel: 1_200_000,
      fun: 1_000_000,
      shop: 1_620_000,
    });
  });
});

describe('the decision for a start day', () => {
  it('SINK-5: two different days', async () => {
    const { first, second } = await budgetPair(team);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await syncInOrder(second, first);

    await open(first);
    await openRow(/^Awal bulan, Tanggal 25 atau 28, Pilih$/);
    await card(/^Tanggal 25, Belum dipakai, .*Peralihan 1–24 Des, Berikutnya 25 Des – 24 Jan$/);
    await card(/^Tanggal 28, Dipakai sekarang, .*Peralihan 1–27 Des, Berikutnya 28 Des – 27 Jan$/);
    await press('Pakai tanggal 25');
    await answered();
    expect(await decisionsOf(first)).toEqual([]);
  });

  it('SINK-5: two different days show the periods of the change after the first new day', async () => {
    const { first, second } = await budgetPair(team);
    at('2026-12-21', first, second);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await syncInOrder(second, first);
    at('2026-12-30', first);

    await open(first);
    await openRow(/^Awal bulan, Tanggal 25 atau 28, Pilih$/);
    await card(/^Tanggal 25, .*Peralihan 1–24 Des, Berikutnya 25 Des – 24 Jan$/);
    await card(/^Tanggal 28, .*Peralihan 1–27 Des, Berikutnya 28 Des – 27 Jan$/);
  });

  it.each(['first', 'second'] as const)(
    'R-2.3: the change is after the new day, on the %s phone',
    async (opened) => {
      const phones = await budgetPair(team);
      at('2026-12-30', phones.first, phones.second);
      await saveStartDay(phones.first.context, 25);
      await saveStartDay(phones.second.context, 28);
      await syncInOrder(phones.second, phones.first);
      await mustSync(phones.second);

      await open(phones[opened]);
      await openRow(/^Awal bulan, Tanggal 25 atau 28, Pilih$/);
      await card(/^Tanggal 25, .*Peralihan 1–24 Des, Berikutnya 25 Des – 24 Jan$/);
      await card(/^Tanggal 28, .*Peralihan 1–27 Des, Berikutnya 28 Des – 27 Jan$/);
    },
  );

  it('SINK-5: two different days have a mark on Awal bulan', async () => {
    const { first, second } = await budgetPair(team);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await syncInOrder(second, first);

    await open(first, '/settings');
    await press(/^Awal bulan, Perlu dipilih, Tanggal 28$/);
    await press('Pakai tanggal 25');
    await expectPath(/^\/start-day$/);
    await shows('Awal bulan dipilih');
    await shows('Semua HP memakai tanggal 25.');
  });

  it('SINK-5: three different days', async () => {
    const { first, second, third } = await phonesOfThree();
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await saveStartDay(third.context, 27);
    await mustSync(second, third, first);

    await open(first);
    await openRow(/^Awal bulan, Tanggal 25, 27, atau 28, Pilih$/);
    await press('Pakai tanggal 27');
    await answered();
    expect(await decisionsOf(first)).toEqual([]);
  });

  it('ANG-9: two limits come into one period', async () => {
    const { first, second } = await budgetPair(team, {});
    at('2026-12-21', first, second);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await nextLimit(first, 800_000);
    await nextLimit(second, 1_000_000);
    await mustSync(second, first, second);

    await open(first);
    await openRow(/^Hiburan, Batas anggaran, 2 jumlah, Pilih$/);
    await shows(/Keduanya tidak dijumlahkan\.$/);
    await press(/^Pakai Rp 800\.000 dari /);
    await expectPath(/^\/account\/sync$/);
    await heading('1 data perlu dipilih');
  });

  it('ANG-10: a move and two limits in one period', async () => {
    const { first, second, wallet } = await budgetPair(team, { fun: 1_000_000 });
    at('2026-12-21', first, second);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    at('2026-12-26', first, second);
    await first.spend(wallet, 'Tiket konser', 980_000, {
      categoryId: categoryOf(first, 'fun'),
      date: '2026-12-26' as never,
    });
    await setLimit(first, 'fun', 800_000);
    await setLimit(first, 'travel', 1_200_000);
    await move(first, 'travel', 180_000, 'fun');
    await mustSync(second, first, second);

    await open(first, '/budgets');
    await press(/^Hiburan, .*Perlu dipilih/);
    await fireEvent.press(await screen.findByRole('radio', { name: /Hiburan Rp 980\.000/ }));
    await press(/^Pakai pilihan \d$/);
    await expectPath(/^\/budgets$/);
    await shows('Batas dipilih');
    expect(await limitsOf(first)).toEqual({ fun: 980_000, travel: 1_020_000 });
  });
});

describe('the decision after a join', () => {
  it('SINK-7: limits on the two sides', async () => {
    const { second } = await joined(
      (phone) => setLimit(phone, 'fun', 800_000),
      (phone) => setLimit(phone, 'fun', 1_000_000),
    );

    await open(second);
    await openRow(/^Hiburan, Batas anggaran, 2 jumlah, Pilih$/);
    await press(/^Pakai Rp 1\.000\.000 dari /);
    await answered();
    expect((await limitsOf(second)).fun).toBe(1_000_000);
  });

  it('SINK-7: different start days', async () => {
    const { second } = await joined(
      (phone) => saveStartDay(phone.context, 28),
      (phone) => saveStartDay(phone.context, 25),
    );

    await open(second);
    await openRow(/^Awal bulan, Tanggal 25 atau 28, Pilih$/);
    await card(/^Tanggal 28, Dipakai sekarang, /);
    await press('Pakai tanggal 25');
    await answered();
    expect(await decisionsOf(second)).toEqual([]);
  });
});

describe('the decision for refunds', () => {
  it.each(['Ubah', 'Hapus'])('SINK-6: two refunds that are too much, %s', async (verb) => {
    const { first, second, expense } = await phonesWithExpense();
    await refundFrom(first, expense, 60_000);
    await refundFrom(second, expense, 70_000);
    await syncInOrder(second, first);

    await open(first);
    await openRow(/, Dana kembali, lebih dari belanja, Pilih$/);
    await heading('Lebih dari belanjanya');
    await shows(/Jumlahnya Rp 130\.000\.$/);
    await shows(/saldo dan anggaran hanya menghitung Rp 70\.000\.$/);
    screen.getByRole('radio', { name: /^Rp 60\.000, .*Tidak dihitung dulu$/ });
    await press(`${verb} Rp 60.000`);
    if (verb === 'Ubah') {
      await shows('Paling banyak Rp 30.000. Rp 70.000 sudah kembali.');
    } else {
      await answered();
    }
  });

  it('AKSES-1: the refunds of an expense name their phone', async () => {
    const { first, second, expense } = await phonesWithExpense();
    await refundFrom(first, expense, 60_000);
    await refundFrom(second, expense, 70_000);
    await syncInOrder(second, first);

    await open(first, `/records/${expense}`);
    await card(/HP lain, 21 Des/);
  });

  it('SINK-6: three refunds that are too much', async () => {
    const { first, second, third, wallet } = await phonesOfThree();
    const expense = await spendIn(first, wallet, 'fun', 100_000);
    await mustSync(first, second, third);
    await refundFrom(first, expense, 60_000);
    await refundFrom(second, expense, 70_000);
    await refundFrom(third, expense, 50_000);
    await mustSync(second, third, first);

    await open(first);
    await openRow(/, Dana kembali, lebih dari belanja, Pilih$/);
    await shows(/Jumlahnya Rp 180\.000\.$/);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('ANG-8: the maximum is not less than zero with three refunds', async () => {
    const { first, second, third, wallet } = await phonesOfThree();
    const expense = await spendIn(first, wallet, 'fun', 100_000);
    await mustSync(first, second, third);
    await refundFrom(first, expense, 60_000);
    await refundFrom(second, expense, 70_000);
    await refundFrom(third, expense, 50_000);
    await mustSync(second, third, first);

    await open(first);
    await openRow(/, Dana kembali, lebih dari belanja, Pilih$/);
    await fireEvent.press(await screen.findByRole('radio', { name: /^Rp 50\.000, / }));
    await press('Ubah Rp 50.000');
    await shows(/^Paling banyak Rp 0\./);
    expect(screen.queryByText(/-Rp|−Rp/)).toBeNull();
  });

  it.each(['Pertahankan keduanya', 'Hapus keduanya di semua HP'])(
    'SINK-6: a refund against the deletion of the expense, %s',
    async (button) => {
      const { first, second, expense } = await phonesWithExpense();
      await refundFrom(first, expense, 40_000);
      await deleteRecord(second.context, expense);
      await syncInOrder(second, first);

      await open(first);
      await openRow(/, Belanja dihapus, dana kembali baru, Pilih$/);
      await heading('Pertahankan keduanya?');
      await shows(/ dihapus di HP lain\. HP ini mencatat Rp 40\.000 kembali /);
      screen.getByText('Dihapus di HP lain');
      await press(button);
      await answered();
    },
  );

  it('SINK-5: a smaller expense on the other phone', async () => {
    const { first, second, expense } = await phonesWithExpense();
    await refundFrom(first, expense, 80_000);
    await second.change(expense, 50_000);
    await syncInOrder(second, first);

    await open(first);
    await openRow(/, Dana kembali, lebih dari belanja, Pilih$/);
    await card(/^Dana kembali, Tidak dihitung dulu, \+Rp 80\.000$/);
    await shows(
      / diubah dari Rp 100\.000 jadi Rp 50\.000 di HP lain\. HP ini mencatat Rp 80\.000 /,
    );
    screen.getByText('Diubah di HP lain');
    screen.getByRole('button', { name: 'Ubah dana kembali' });
    screen.getByRole('button', { name: 'Ubah belanja' });
    await press('Hapus dana kembali');
    await answered();
  });
});
