import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import type { BuiltInCategoryKey, EntryInput } from '@/data/types';
import { createWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { listRecords, type RecordFilter } from './recordList';
import { saveRecord } from './recordRepository';

const day = (number: number) => parseLocalDate(`2026-12-${number}`);
const december = { start: parseLocalDate('2026-12-01'), end: parseLocalDate('2026-12-31') };
const november = { start: parseLocalDate('2026-11-01'), end: parseLocalDate('2026-11-30') };

describe('recordList', () => {
  let data: TestData;
  let categoryIds: Map<string, string>;
  const category = (key: BuiltInCategoryKey) => categoryIds.get(key) ?? '';
  const save = (name: string, whole: number, values: Partial<EntryInput> = {}) =>
    saveRecord(data, {
      id: name,
      type: 'expense',
      amount: rupiah(whole),
      name,
      date: day(21),
      walletId: 'cash',
      categoryId: values.type === 'transfer' || values.parts ? null : category('food'),
      ...values,
    } as EntryInput);
  const transfer = (name: string, whole: number, values: Partial<EntryInput> = {}) =>
    save(name, whole, {
      type: 'transfer',
      walletId: 'bank',
      destinationWalletId: 'cash',
      fee: null,
      ...values,
    } as Partial<EntryInput>);
  const list = (filter: RecordFilter = {}) =>
    listRecords(data, filter, { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' });
  const rowsOf = async (filter?: RecordFilter) =>
    (await list(filter)).days.flatMap(({ records }) =>
      records.map(({ record, shownAmount }) => [
        'name' in record ? record.name : record.kind,
        shownAmount.amount / 100,
      ]),
    );

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
    const { expense, income } = await listCategories(data);
    categoryIds = new Map(
      [...income, ...expense].map(({ id, builtInKey }) => [`${builtInKey}`, id]),
    );
    for (const [id, name] of [
      ['cash', 'Tunai'],
      ['bank', 'Rekening Utama'],
      ['digital', 'Dompet digital'],
    ] as const) {
      await createWallet(data, {
        id,
        name,
        type: 'bank',
        shownOpeningBalance: rupiah(1_000_000),
        openingDate: november.start,
      });
    }
  });

  it('PRD 2.1, CAT-3: groups the records by day with the newest first', async () => {
    await save('Bensin', 50_000, { date: day(17) });
    await transfer('Isi dompet digital', 500_000, {
      date: day(17),
      destinationWalletId: 'digital',
    } as Partial<EntryInput>);
    await save('Kopi', 18_000);
    data.setNow('2026-12-21T13:00:00+07:00');
    await save('Makan siang', 32_000);
    const { count, total, days } = await list({ period: december });
    expect([count, total]).toEqual([4, rupiah(-100_000)]);
    expect(days.map(({ date, total: dayTotal }) => [date, dayTotal])).toEqual([
      ['2026-12-21', rupiah(-50_000)],
      ['2026-12-17', rupiah(-50_000)],
    ]);
    expect(await rowsOf()).toEqual([
      ['Makan siang', -32_000],
      ['Kopi', -18_000],
      ['Isi dompet digital', 500_000],
      ['Bensin', -50_000],
    ]);
  });

  it('CAT-4: shows the fee below its transfer and counts it in the day', async () => {
    await save('Bensin', 50_000);
    await transfer('Tarik tunai', 500_000, { fee: rupiah(2_500) } as Partial<EntryInput>);
    await transfer('Pindah', 10_000, { fee: rupiah(1_000) } as Partial<EntryInput>);
    expect((await list()).days[0]?.total).toEqual(rupiah(-53_500));
    expect(await rowsOf()).toEqual([
      ['Pindah', 10_000],
      ['fee', -1_000],
      ['Tarik tunai', 500_000],
      ['fee', -2_500],
      ['Bensin', -50_000],
    ]);
    expect(await rowsOf({ categoryId: category('fee') })).toEqual([
      ['fee', -1_000],
      ['fee', -2_500],
    ]);
    expect(await rowsOf({ search: 'biaya' })).toHaveLength(2);
  });

  it('gives no total for a day with only an income', async () => {
    const salary = (await listCategories(data)).income[0]?.id;
    await save('Bonus', 500_000, { type: 'income', categoryId: salary });
    expect(await list()).toMatchObject({ count: 1, total: null, days: [{ total: null }] });
    expect(await rowsOf()).toEqual([['Bonus', 500_000]]);
  });

  it('PRD 2.1: finds a text in a name without a difference in capital letters', async () => {
    await save('Kopi', 18_000);
    await save('Kopi susu', 22_000);
    await save('Parkir', 5_000);
    const { count, total } = await list({ search: 'kopi', period: december });
    expect([count, total]).toEqual([2, rupiah(-40_000)]);
    expect(await list({ search: 'Bensin' })).toEqual({ count: 0, total: null, days: [] });
  });

  it('PRD 2.1: filters by month, and the wallet works together with the search', async () => {
    await save('Buku', 40_000, { date: parseLocalDate('2026-11-30') });
    await save('Kopi', 18_000);
    await save('Kopi digital', 25_000, { walletId: 'digital' });
    expect(await rowsOf({ period: november })).toEqual([['Buku', -40_000]]);
    expect(await rowsOf({ period: december })).toHaveLength(2);
    expect(await rowsOf()).toHaveLength(3);
    expect(await rowsOf({ search: 'kopi', walletId: 'cash' })).toEqual([['Kopi', -18_000]]);
  });

  it('CAT-3: a transfer is in the list of its two wallets', async () => {
    await transfer('Tarik tunai', 50_000);
    expect(await rowsOf({ walletId: 'cash' })).toEqual([['Tarik tunai', 50_000]]);
    expect(await rowsOf({ walletId: 'bank' })).toEqual([['Tarik tunai', 50_000]]);
    expect(await rowsOf({ walletId: 'digital' })).toEqual([]);
  });

  it('R-4.1: a category shows only its part of a split', async () => {
    await save('Belanja dapur', 100_000, {
      categoryId: undefined,
      parts: [
        { categoryId: category('food'), amount: rupiah(70_000) },
        { categoryId: category('house'), amount: rupiah(30_000) },
      ],
    });
    const food = await list({ categoryId: category('food') });
    expect([food.count, food.total, food.days[0]?.total]).toEqual([
      1,
      rupiah(-70_000),
      rupiah(-70_000),
    ]);
    expect(await rowsOf({ categoryId: category('house') })).toEqual([['Belanja dapur', -30_000]]);
    expect(await rowsOf({ categoryId: category('transport') })).toEqual([]);
    expect(await rowsOf()).toEqual([['Belanja dapur', -100_000]]);
  });
});
