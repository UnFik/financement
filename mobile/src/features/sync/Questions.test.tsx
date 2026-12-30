import { choose, heading, openSync, press, screen, shows, signUp, waitFor } from '@/test/syncPages';
import { Dimensions } from 'react-native';
import { changeRecord, getRecord } from '@/data/records/recordRepository';
import { deleteRecord, listDeletedRecords } from '@/data/records/trash';
import { checkAccount } from '@/data/server/accountRepository';
import * as questionData from '@/data/sync/questions';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectPath, refreshApp } from '@/test/startApp';
import { expectEqual } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';
import {
  amountOf,
  amountsInHistory,
  balanceOf,
  choose as select,
  expectNoQuestion,
  hasAmount,
  phonesWithRecord,
} from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const usualWindow = Dimensions.get('window');
const setTextSize = (fontScale: number) =>
  Dimensions.set({ window: { ...usualWindow, fontScale } });

beforeEach(() => setTextSize(1));

const button = (name: string | RegExp) => screen.queryByRole('button', { name });
const card = (name: string | RegExp) => screen.queryByRole('radio', { name });

async function openQuestion(phone: Phone, name: string, isOnline = true) {
  await checkAccount(phone.context).catch(() => undefined);
  await openSync(phone, undefined, isOnline);
  await press(new RegExp(`^${name}, .*Pilih$`));
}

async function selected() {
  await expectPath(/^\/account\/sync$/);
  await waitFor(() => expect(screen.queryByRole('button', { name: /, Pilih$/ })).toBeNull());
}

async function twoAmounts(count = 2) {
  const phones = await phonesWithRecord(team, 'Kopi', 20_000, count);
  await phones.first.change(phones.id, 25_000);
  await phones.second.change(phones.id, 30_000);
  return phones;
}

async function changeAndDeletion(order: 'first' | 'second' = 'second') {
  const phones = await phonesWithRecord(team, 'Bensin', 40_000);
  const { first, second, id } = phones;
  await first.change(id, 50_000);
  await deleteRecord(second.context, id);
  const [start, end] = order === 'first' ? [first, second] : [second, first];
  await mustSync(start, end, start);
  return phones;
}

function holdList() {
  const read = questionData.listQuestions;
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const spy = jest
    .spyOn(questionData, 'listQuestions')
    .mockImplementation((context) => gate.then(() => read(context)));
  return {
    release: () => {
      release();
      spy.mockRestore();
    },
  };
}

const showsSynced = () =>
  screen.findByText('Semua sudah tersinkron', {}, { timeout: 1_000 }).then(
    () => true,
    () => false,
  );

describe('the list of questions', () => {
  it('The list of questions is not ready', async () => {
    const { first, second } = await twoAmounts();
    await mustSync(second, first, second);
    await checkAccount(first.context);
    const list = holdList();
    await openSync(first);
    expect(await showsSynced()).toBe(false);
    list.release();
    await heading('1 catatan perlu dipilih');
  });

  it('The list of questions is not ready: the page opens again with an old list', async () => {
    const { first, second } = await twoAmounts();
    await checkAccount(first.context);
    await openSync(first, '/account');
    await press('Lanjut ke sinkronisasi');
    await heading('Semua sudah tersinkron');
    await press('Kembali');
    await expectPath(/^\/account$/);
    await mustSync(second, first);
    const list = holdList();
    await press('Lanjut ke sinkronisasi');
    await expectPath(/^\/account\/sync$/);
    expect(await showsSynced()).toBe(false);
    list.release();
    await heading('1 catatan perlu dipilih');
  });
});

describe('a sync brings a question while the page is open', () => {
  it('The list of questions is not ready: the sync brings the question', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000, 2);
    await first.change(id, 25_000);
    await mustSync(first);
    await checkAccount(first.context);
    await openSync(first);
    await heading('Semua sudah tersinkron');
    await second.change(id, 30_000);
    await mustSync(second);
    const list = holdList();
    await press('Sinkronkan sekarang');
    expect(await showsSynced()).toBe(false);
    list.release();
    await heading('1 catatan perlu dipilih');
  });
});

describe('two versions of a record', () => {
  it('SINK-5: shows the version that arrived first, and saves the selection', async () => {
    const { first, second, id, wallet } = await twoAmounts();
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      expect(await amountOf(phone, id)).toBe(30_000);
      expect(await balanceOf(phone, wallet)).toBe(69_000);
    }
    await openSync(first, '/records');
    await waitFor(() => screen.getByRole('button', { name: /^Kopi, Perlu dipilih, .*30\.000$/ }));
    await press(/^Kopi, Perlu dipilih/);
    await heading('Mana yang benar?');
    await shows('Pilih versi');
    await shows('Kopi, 21 Des. Diubah di dua HP saat tanpa internet.');
    await shows('Sampai kamu memilih, semua HP memakai Rp 30.000.');
    screen.getByLabelText(/^HP ini, Kopi, Rp\s25\.000, Diubah .*, Belum dipakai$/);
    screen.getByLabelText(/^HP lain, Kopi, Rp\s30\.000, Diubah .*, Dipakai sekarang$/);
    expect(button(/^Pakai Rp\s30\.000 dari HP lain$/)).toBeOnTheScreen();
    await press(/^Pakai Rp\s25\.000 dari HP ini$/);
    await expectPath(/^\/records$/);
    await waitFor(() => screen.getByRole('button', { name: /^Kopi, Tunai, .*25\.000$/ }));
    expect(screen.queryByText('Perlu dipilih')).toBeNull();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await balanceOf(second, wallet)).toBe(74_000);
    expect(await amountsInHistory(second, id)).toEqual(new Set([NaN, 20_000, 25_000, 30_000]));
  });

  it('SINK-5: another order gives another version, and the clock does not decide', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    second.context.setNow('2026-12-22T09:00:00+07:00');
    await second.change(id, 30_000);
    await first.change(id, 25_000);
    await mustSync(first, second, first);
    await openQuestion(second, 'Kopi');
    await shows('Sampai kamu memilih, semua HP memakai Rp 25.000.');
    screen.getByLabelText(/^HP lain, Kopi, Rp\s25\.000, Diubah 21 Des, .*, Dipakai sekarang$/);
    screen.getByLabelText(/^HP ini, Kopi, Rp\s30\.000, Diubah \d\d\.\d\d, Belum dipakai$/);
  });

  it('SINK-5: a selection without internet reaches the other phone later', async () => {
    const { first, second, id } = await twoAmounts();
    await mustSync(second, first, second);
    await checkAccount(first.context);
    team.network.goOffline();
    await openSync(first, undefined, false);
    await shows('Sedang tanpa internet. Kamu tetap bisa memilih sekarang.');
    await press(/^Kopi, .*Pilih$/);
    await press(/^Pakai Rp\s25\.000/);
    await selected();
    expect(await amountOf(first, id)).toBe(25_000);
    expect(await amountOf(second, id)).toBe(30_000);
    team.network.goOnline();
    await mustSync(first, second);
    await expectNoQuestion(first, second);
    expect(await amountOf(second, id)).toBe(25_000);
  });

  it('SINK-5: different selections on two phones ask again', async () => {
    const { first, second, id } = await twoAmounts();
    await mustSync(second, first, second);
    await checkAccount(first.context);
    await checkAccount(second.context);
    team.network.goOffline();
    for (const [phone, amount] of [
      [first, '25'],
      [second, '30'],
    ] as const) {
      await openQuestion(phone, 'Kopi', false);
      await press(new RegExp(`^Pakai Rp\\s${amount}\\.000 dari HP ini$`));
      await selected();
      await screen.unmount();
    }
    team.network.goOnline();
    await mustSync(first, second, first);
    for (const phone of [first, second]) expect(await amountOf(phone, id)).toBe(25_000);
    await openQuestion(first, 'Kopi');
    await waitFor(() => screen.getByRole('button', { name: /^Pakai Rp\s25\.000/ }));
    expect(button(/^Pakai Rp\s30\.000/)).toBeOnTheScreen();
  });

  it('SINK-5: shows each different field, and does not mix them', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    await first.change(id, 25_000);
    await second.change(id, 20_000, { name: 'Kopi susu' });
    await mustSync(second, first, second);
    await openQuestion(first, 'Kopi susu');
    await heading('Mana yang benar?');
    screen.getByLabelText(/^HP ini, Kopi susu, Rp\s25\.000, Nama: Kopi, Diubah/);
    screen.getByLabelText(/^HP lain, Kopi susu, Rp\s20\.000, Nama: Kopi susu, Diubah/);
    await press(/^Pakai Rp\s25\.000 dari HP ini$/);
    await selected();
    await mustSync(first, second);
    expect(await second.names()).toEqual(['Gula', 'Kopi']);
    expect(await amountOf(second, id)).toBe(25_000);
  });

  it('SINK-5: two dates give two different buttons', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    await first.change(id, 20_000, { date: parseLocalDate('2026-12-20') });
    await second.change(id, 20_000, { date: parseLocalDate('2026-12-19') });
    await mustSync(second, first, second);
    await checkAccount(first.context);
    await openSync(first);
    await press('Kopi, Isinya berbeda, Pilih');
    await shows('Sampai kamu memilih, semua HP memakai versi dari HP lain.');
    screen.getByLabelText(/^HP ini, Tanggal, 20 Des, /);
    screen.getByLabelText(/^HP lain, Tanggal, 19 Des, /);
    await press('Pakai versi dari HP ini');
    await selected();
    expect((await getRecord(first.context, id))?.date).toBe('2026-12-20');
  });

  it('SINK-5: equal changes do not ask', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    for (const phone of [first, second]) await phone.change(id, 25_000);
    await mustSync(first, second, first);
    await checkAccount(first.context);
    await openSync(first);
    await heading('Semua sudah tersinkron');
    expect(button(/Pilih$/)).toBeNull();
    expect(await amountOf(first, id)).toBe(25_000);
  });

  it.each([25_000, 30_000, 35_000])('SINK-5: three versions, select %i', async (amount) => {
    const { first, second, third, phones, id } = await twoAmounts(3);
    await third.change(id, 35_000);
    await mustSync(second, first, third, first, second);
    for (const phone of phones) expect(await amountOf(phone, id)).toBe(30_000);
    await openQuestion(first, 'Kopi');
    await shows('Kopi, 21 Des. Diubah di tiga HP saat tanpa internet.');
    expect(card(/^Rp\s25\.000, HP ini, \d\d\.\d\d$/)).toBeOnTheScreen();
    expect(card(/^Rp\s30\.000, HP B, \d\d\.\d\d\. Dipakai sekarang$/)).toBeOnTheScreen();
    expect(card(/^Rp\s35\.000, HP C, \d\d\.\d\d$/)).toBeOnTheScreen();
    expect(button('Pilih satu versi')).toBeDisabled();
    const text = `Rp\\s${amount / 1_000}\\.000`;
    await choose(new RegExp(`^${text}, `));
    await press(new RegExp(`^Pakai ${text}$`));
    await selected();
    await mustSync(first, second, third);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await amountOf(third, id)).toBe(amount);
    expect(await amountsInHistory(third, id)).toEqual(
      new Set([NaN, 20_000, 25_000, 30_000, 35_000]),
    );
  });

  it('SINK-5: a transfer and its fee are one version', async () => {
    const { first, second, wallet } = await phonesWithRecord(team, 'Kopi', 20_000);
    const bank = await first.addWallet('Bank Melati', 500_000, { type: 'bank' });
    const id = await first.move(bank, wallet, 50_000, 2_500);
    await mustSync(first, second);
    const change = ({ context, fixtures }: Phone, amount: number, fee: number) =>
      changeRecord(
        context,
        fixtures.transfer({
          id,
          walletId: bank,
          destinationWalletId: wallet,
          amount: rupiah(amount),
          fee: rupiah(fee),
        }),
      );
    await change(first, 60_000, 2_500);
    await change(second, 50_000, 5_000);
    await mustSync(second, first, second);
    await checkAccount(first.context);
    await openSync(first);
    await press(/Nominalnya berbeda, Pilih$/);
    await heading('Mana yang benar?');
    screen.getByLabelText(/^HP ini, .*Rp\s60\.000, Biaya transfer: Rp\s2\.500, /);
    screen.getByLabelText(/^HP lain, .*Rp\s50\.000, Biaya transfer: Rp\s5\.000, /);
    await press(/^Pakai Rp\s60\.000 dari HP ini$/);
    await selected();
    await mustSync(first, second, first);
    await expectEqual(first, second);
    expect(await balanceOf(second, bank)).toBe(437_500);
    expect(await balanceOf(second, wallet)).toBe(139_000);
  });

  it('SINK-5: a new version on the page needs a new look', async () => {
    const { first, second, third, id } = await twoAmounts(3);
    await third.change(id, 35_000);
    await mustSync(second, first);
    await openQuestion(first, 'Kopi');
    await heading('Mana yang benar?');
    await mustSync(third, first);
    await press(/^Pakai Rp\s25\.000 dari HP ini$/);
    await shows('Versinya baru berubah');
    await waitFor(() => screen.getByRole('radio', { name: /^Rp\s35\.000, / }));
    expect((await questionData.listQuestions(first.context))[0]?.versions).toHaveLength(3);
  });

  it('SINK-5: a question that another phone answered is closed', async () => {
    const { first, second, id } = await twoAmounts();
    await mustSync(second, first, second);
    await openQuestion(first, 'Kopi');
    await heading('Mana yang benar?');
    await select(second, id, hasAmount(30_000));
    await mustSync(second, first);
    await refreshApp();
    await heading('Sudah dipilih');
    expect(screen.queryByRole('button', { name: /^Pakai/ })).toBeNull();
  });
});

describe('large text', () => {
  it('AKSES-3: two versions become a list with one button', async () => {
    const { first, second, id } = await changeAndDeletion();
    setTextSize(2);
    await openQuestion(first, 'Bensin');
    await heading('Pertahankan Bensin?');
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(button('Pilih satu versi')).toBeDisabled();
    await choose(/^Rp\s50\.000, HP ini, \d\d\.\d\d\. Dipakai sekarang$/);
    await press(/^Pertahankan Rp\s50\.000$/);
    await selected();
    await mustSync(first, second);
    await expectNoQuestion(first, second);
    expect(await amountOf(second, id)).toBe(50_000);
  });
});

describe('a deletion and a change', () => {
  it.each(['first', 'second'] as const)(
    'SINK-6: asks to keep the record, the %s phone connects first',
    async (order) => {
      const { first, second, id, wallet } = await changeAndDeletion(order);
      for (const phone of [first, second]) {
        expect(await amountOf(phone, id)).toBe(50_000);
        expect(await balanceOf(phone, wallet)).toBe(49_000);
        expect(await listDeletedRecords(phone.context)).toEqual([]);
      }
      await openQuestion(first, 'Bensin');
      await heading('Pertahankan Bensin?');
      await shows('Catatan dihapus');
      await shows('Catatan Bensin dihapus di HP lain, tetapi kamu mengubahnya di HP ini.');
      await shows('Catatan ini tidak akan hilang sebelum kamu memilih.');
      screen.getByLabelText(/^HP lain, Bensin, Dihapus, Pukul \d\d\.\d\d, Tidak ada$/);
      expect(button('Hapus di semua HP')).toBeOnTheScreen();
      await press(/^Pertahankan Rp\s50\.000$/);
      await selected();
      await mustSync(first, second, first);
      await expectNoQuestion(first, second);
      await expectEqual(first, second);
      expect(await second.names()).toEqual(['Bensin', 'Gula']);
      expect(await listDeletedRecords(second.context)).toEqual([]);
    },
  );

  it('SINK-6: deletes the record on all phones', async () => {
    const { first, second, wallet } = await changeAndDeletion();
    await openQuestion(second, 'Bensin');
    await shows('Catatan Bensin dihapus di HP ini, tetapi diubah di HP lain.');
    await press('Hapus di semua HP');
    await selected();
    await mustSync(second, first, second);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    for (const phone of [first, second]) {
      expect(await listDeletedRecords(phone.context)).toHaveLength(1);
      expect(await balanceOf(phone, wallet)).toBe(99_000);
    }
  });

  it('SINK-6: two deletions do not ask', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Bensin', 40_000);
    for (const { context } of [first, second]) await deleteRecord(context, id);
    await mustSync(first, second, first);
    await checkAccount(first.context);
    await openSync(first);
    await heading('Semua sudah tersinkron');
    expect(await listDeletedRecords(first.context)).toHaveLength(1);
  });

  it.each([
    [/^Rp\s50\.000, HP ini/, 50_000],
    [/^Rp\s60\.000, HP C, .*Dipakai sekarang$/, 60_000],
    [/^Hapus di semua HP, Dihapus di HP B, \d\d\.\d\d$/, null],
  ])('SINK-6: two changes and one deletion, select %s', async (name, amount) => {
    const { first, second, third, phones, id } = await phonesWithRecord(team, 'Bensin', 40_000, 3);
    await first.change(id, 50_000);
    await third.change(id, 60_000);
    await deleteRecord(second.context, id);
    await mustSync(second, third, first, second, third);
    for (const phone of phones) expect(await amountOf(phone, id)).toBe(60_000);
    await openQuestion(first, 'Bensin');
    await heading('Pertahankan Bensin?');
    await shows('Bensin, 21 Des. Dua HP mengubahnya dan satu HP menghapusnya saat tanpa internet.');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    await choose(name);
    await press(amount === null ? 'Hapus di semua HP' : /^Pakai Rp/);
    await selected();
    await mustSync(first, second, third);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await amountOf(second, id)).toBe(amount);
  });
});

describe('the list on "Sinkronisasi"', () => {
  it('SINK-6: two records wait, and the user can close the question', async () => {
    const { first, second, wallet, id } = await twoAmounts();
    const fuel = await first.spend(wallet, 'Bensin', 40_000);
    await mustSync(second, first, second);
    await first.change(fuel, 50_000);
    await deleteRecord(second.context, fuel);
    await mustSync(second, first, second);
    await checkAccount(first.context);
    await openSync(first);
    await heading('2 catatan perlu dipilih');
    expect(button('Kopi, Nominalnya berbeda, Pilih')).toBeOnTheScreen();
    expect(button('Bensin, Dihapus di HP lain, Pilih')).toBeOnTheScreen();
    await press('Kopi, Nominalnya berbeda, Pilih');
    await heading('Mana yang benar?');
    await press('Kembali');
    await heading('2 catatan perlu dipilih');
    expect(await questionData.listQuestions(first.context)).toHaveLength(2);
    expect(await amountOf(first, id)).toBe(30_000);
    await first.spend(wallet, 'Roti', 5_000);
    await press('Kopi, Nominalnya berbeda, Pilih');
    await press(/^Pakai Rp\s30\.000/);
    await heading('1 catatan perlu dipilih');
    await press('Bensin, Dihapus di HP lain, Pilih');
    await press(/^Pertahankan/);
    await mustSync(first, second);
    await heading('Semua sudah tersinkron');
    expect(button(/Pilih$/)).toBeNull();
  });

  it('SINK-5: a phone without sync has no question', async () => {
    const alone = await createPhone('HP D');
    await alone.addWallet('Tunai', 1_000);
    await signUp(team, alone);
    await openSync(alone, '/account/sync/questions/record/none');
    await expectPath(/^\/account\/sync$/);
  });
});
