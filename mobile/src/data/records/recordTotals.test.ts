import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import type { EntryInput } from '@/data/types';
import { createWallet, listWallets } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { createTestData, type TestData } from '@/test/createTestData';
import { listRecords } from './recordList';
import { saveRecord } from './recordRepository';
import { getOldestRecordDate, getPeriodTotals, getWalletTotals, hasRecords } from './recordTotals';
import { deleteRecord } from './trash';

const today = parseLocalDate('2026-12-21');
const december = periodOf(today, 1);
const january = periodOf(parseLocalDate('2027-01-01'), 1);

describe('recordTotals', () => {
  let data: TestData;
  let categoryId: { expense: string; income: string; transfer: undefined };
  const save = (type: EntryInput['type'], whole: number, walletId: string, values = {}) =>
    saveRecord(data, {
      id: data.newId(),
      type,
      amount: rupiah(whole),
      name: 'Catatan',
      date: today,
      walletId,
      categoryId: categoryId[type],
      ...values,
    } as EntryInput);
  const toCash = { destinationWalletId: 'cash', fee: null };
  const addWallet = (id: string, whole: number, type: 'cash' | 'credit_card' = 'cash') =>
    createWallet(data, {
      id,
      name: id,
      type,
      shownOpeningBalance: rupiah(whole),
      openingDate: december.start,
    });

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
    const { expense, income } = await listCategories(data);
    categoryId = {
      expense: expense[0]?.id ?? '',
      income: income[0]?.id ?? '',
      transfer: undefined,
    };
    await addWallet('bank', 1_000_000);
    await addWallet('cash', 100_000);
  });

  it('CAT-3: the month totals do not have a transfer', async () => {
    await save('income', 5_000_000, 'bank');
    await save('expense', 18_000, 'cash');
    await save('expense', 32_000, 'cash');
    await save('transfer', 50_000, 'bank', toCash);
    expect(await getPeriodTotals(data, december)).toEqual({
      moneyIn: rupiah(5_000_000),
      moneyOut: rupiah(50_000),
    });
    expect(personalBalance(await listWallets(data))).toEqual(rupiah(6_050_000));
    const { days } = await listRecords(data, {}, { fee: '', adjustment: '' });
    expect(days[0]?.total).toEqual(rupiah(-50_000));
    expect(await getPeriodTotals(data, january)).toEqual({
      moneyIn: rupiah(0),
      moneyOut: rupiah(0),
    });
  });

  it('CAT-4, KAY-1: the month totals have a fee and a purchase with a card', async () => {
    await addWallet('card', 500_000, 'credit_card');
    await save('transfer', 50_000, 'bank', { ...toCash, fee: rupiah(2_500) });
    await save('expense', 100_000, 'card');
    expect(await getPeriodTotals(data, december)).toEqual({
      moneyIn: rupiah(0),
      moneyOut: rupiah(102_500),
    });
  });

  it('CAT-3: the totals of one wallet include transfers and their fee', async () => {
    await save('transfer', 1_000_000, 'bank', { ...toCash, fee: rupiah(2_500) });
    await save('expense', 312_000, 'cash');
    expect(await getWalletTotals(data, 'cash', december)).toEqual({
      moneyIn: rupiah(1_000_000),
      moneyOut: rupiah(312_000),
    });
    expect(await getWalletTotals(data, 'bank', december)).toEqual({
      moneyIn: rupiah(0),
      moneyOut: rupiah(1_002_500),
    });
    expect(await getWalletTotals(data, 'bank', january)).toEqual({
      moneyIn: rupiah(0),
      moneyOut: rupiah(0),
    });
  });

  it('TGL-1: a change of the time zone moves no record', async () => {
    data.setNow('2026-12-31T23:30:00+07:00');
    const date = parseLocalDate('2026-12-31');
    await save('expense', 18_000, 'cash', { date });
    data.setTimeZone('Asia/Jayapura');
    expect(await getPeriodTotals(data, december)).toMatchObject({ moneyOut: rupiah(18_000) });
    const { days } = await listRecords(data, { period: december }, { fee: '', adjustment: '' });
    expect(days).toMatchObject([{ date, records: [{ record: { timeZone: 'Asia/Jakarta' } }] }]);
  });

  it('UMUM-3: tells if there is a record', async () => {
    expect(await hasRecords(data)).toBe(false);
    await save('expense', 18_000, 'cash');
    expect(await hasRecords(data)).toBe(true);
  });

  it('PRD 2.1: the oldest date does not use a record in the trash', async () => {
    expect(await getOldestRecordDate(data)).toBeNull();
    await save('expense', 18_000, 'cash');
    await save('expense', 5_000, 'cash', { date: december.start });
    expect(await getOldestRecordDate(data)).toBe(december.start);
    const { days } = await listRecords(data, {}, { fee: 'Biaya', adjustment: 'Penyesuaian' });
    await deleteRecord(data, days.at(-1)?.records[0]?.record.id ?? '');
    expect(await getOldestRecordDate(data)).toBe(today);
  });
});
