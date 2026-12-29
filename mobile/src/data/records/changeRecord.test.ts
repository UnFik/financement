import { archiveCategory } from '@/data/categories/categoryRepository';
import type { EntryInput } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { createTestData, type TestData } from '@/test/createTestData';
import { saveAdjustment } from './adjustment';
import { listHistory } from './history';
import { createRecordFixtures, type RecordFixtures } from './recordFixtures';
import { listRecords } from './recordList';
import { changeRecord, getRecord, saveRecord } from './recordRepository';
import { getPeriodTotals } from './recordTotals';

const today = parseLocalDate('2026-12-21');
const december = periodOf(today, 1);
const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };

describe('changeRecord', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const change = (input: EntryInput) => changeRecord(data, input);
  const archive = (id: string) =>
    data.database.run('UPDATE wallets SET archived_at = 1 WHERE id = ?', [id]);
  const readFees = () =>
    data.database.all<{ id: string }>('SELECT id FROM records WHERE transfer_id IS NOT NULL');

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 100_000);
    await fixtures.addWallet('bank', 1_000_000);
  });

  it('CAT-5: a change of the amount changes the balance and the totals', async () => {
    await saveRecord(data, fixtures.expense());
    expect(await change(fixtures.expense({ amount: rupiah(20_000) }))).toHaveProperty(
      'activated',
      [],
    );
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(80_000));
    expect(await getPeriodTotals(data, december)).toMatchObject({ moneyOut: rupiah(20_000) });
  });

  it('CAT-5: a change of the wallet changes the two balances', async () => {
    await saveRecord(data, fixtures.expense());
    await change(fixtures.expense({ walletId: 'bank' }));
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(100_000));
    expect(await fixtures.balanceOf('bank')).toEqual(rupiah(982_000));
  });

  it('CAT-5: a change of the date moves the record to a different month', async () => {
    await fixtures.addWallet('old', 100_000, { openingDate: parseLocalDate('2026-11-01') });
    await saveRecord(data, fixtures.expense({ walletId: 'old' }));
    const date = parseLocalDate('2026-11-30');
    await change(fixtures.expense({ walletId: 'old', date }));
    expect(await getPeriodTotals(data, december)).toMatchObject({ moneyOut: rupiah(0) });
    expect(await getPeriodTotals(data, periodOf(date, 1))).toMatchObject({
      moneyOut: rupiah(18_000),
    });
    expect(await fixtures.balanceOf('old')).toEqual(rupiah(82_000));
  });

  it('CAT-5: a change of the category changes the filter', async () => {
    await saveRecord(data, fixtures.expense());
    const categoryId = fixtures.category('entertainment');
    await change(fixtures.expense({ categoryId }));
    expect(await listRecords(data, { categoryId }, names)).toMatchObject({ count: 1 });
    expect(await listRecords(data, { categoryId: fixtures.category('food') }, names)).toMatchObject(
      { count: 0 },
    );
  });

  it('UMUM-5: keeps the id, the time of the record and the values before and after', async () => {
    await saveRecord(data, fixtures.expense());
    const saved = await getRecord(data, 'coffee');
    data.setNow('2026-12-21T10:00:00+07:00');
    data.setTimeZone('Asia/Jayapura');
    const changedAt = data.now();
    await change(fixtures.expense({ amount: rupiah(20_000) }));
    expect(await getRecord(data, 'coffee')).toEqual({ ...saved, amount: rupiah(20_000) });
    const [, row] = await listHistory(data, 'record', 'coffee');
    expect(row).toMatchObject({
      changedAt,
      valueBefore: { amount: 1_800_000 },
      valueAfter: { amount: 2_000_000 },
    });
  });

  it('adds no history when nothing changed', async () => {
    await saveRecord(data, fixtures.expense());
    data.setNow('2026-12-21T10:00:00+07:00');
    await change(fixtures.expense());
    expect(await listHistory(data, 'record', 'coffee')).toHaveLength(1);
  });

  it('changes an income', async () => {
    await saveRecord(data, fixtures.income());
    await change(fixtures.income({ name: 'Bonus', categoryId: fixtures.category('bonus') }));
    expect(await getRecord(data, 'salary')).toMatchObject({
      kind: 'income',
      name: 'Bonus',
      category: { builtInKey: 'bonus' },
    });
  });

  it('R-4.1: changes the parts, and changes between one category and many', async () => {
    const parts = (food: number, house: number) => [
      { categoryId: fixtures.category('food'), amount: rupiah(food) },
      { categoryId: fixtures.category('house'), amount: rupiah(house) },
    ];
    const amount = rupiah(100_000);
    await saveRecord(data, fixtures.expense({ amount }));
    await change(fixtures.expense({ amount, parts: parts(70_000, 30_000) }));
    expect(await getRecord(data, 'coffee')).toMatchObject({ kind: 'split' });
    await change(fixtures.expense({ amount, parts: parts(60_000, 40_000) }));
    expect(await getRecord(data, 'coffee')).toMatchObject({
      parts: [{ amount: rupiah(60_000) }, { amount: rupiah(40_000) }],
    });
    expect((await listHistory(data, 'record', 'coffee'))[2]).toMatchObject({
      valueBefore: { parts: [{ amount: 7_000_000 }, { amount: 3_000_000 }] },
      valueAfter: { parts: [{ amount: 6_000_000 }, { amount: 4_000_000 }] },
    });
    await change(fixtures.expense({ amount }));
    expect(await getRecord(data, 'coffee')).toMatchObject({ kind: 'expense' });
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(0));
  });

  it('CAT-4: changes, moves and removes the fee of a transfer', async () => {
    const date = parseLocalDate('2026-12-20');
    await saveRecord(data, fixtures.transfer({ fee: rupiah(2_500) }));
    const id = (await readFees())[0]?.id ?? '';
    await change(fixtures.transfer({ fee: rupiah(5_000), date }));
    expect(await getRecord(data, id)).toMatchObject({ amount: rupiah(5_000), date });
    expect(await fixtures.balanceOf('bank')).toEqual(rupiah(945_000));
    await change(
      fixtures.transfer({ fee: rupiah(5_000), walletId: 'cash', destinationWalletId: 'bank' }),
    );
    expect(await getRecord(data, id)).toMatchObject({ wallet: { id: 'cash' }, date: today });
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(45_000));
    await change(fixtures.transfer());
    expect(await getRecord(data, id)).toBeNull();
    expect(await fixtures.balanceOf('bank')).toEqual(rupiah(950_000));
    expect((await listHistory(data, 'record', id)).at(-1)).toMatchObject({
      valueBefore: { amount: 500_000 },
      valueAfter: null,
    });
  });

  it('CAT-4: adds a fee, which stays directly below its transfer', async () => {
    await saveRecord(data, fixtures.transfer());
    data.setNow('2026-12-21T10:00:00+07:00');
    await saveRecord(data, fixtures.expense());
    data.setNow('2026-12-21T11:00:00+07:00');
    await change(fixtures.transfer({ fee: rupiah(2_500) }));
    const { days } = await listRecords(data, {}, names);
    expect(days[0]?.records.map(({ record }) => record.kind)).toEqual([
      'expense',
      'transfer',
      'fee',
    ]);
  });

  it('refuses a different type, an adjustment, a fee, and a record that is not there', async () => {
    await saveRecord(data, fixtures.expense());
    await saveRecord(data, fixtures.transfer({ fee: rupiah(2_500) }));
    await saveAdjustment(data, { id: 'fix', walletId: 'cash', shownRealBalance: rupiah(1) });
    const feeId = (await readFees())[0]?.id;
    await expect(change(fixtures.income({ id: 'coffee' }))).rejects.toThrow('record_type_fixed');
    await expect(change(fixtures.expense({ id: 'fix' }))).rejects.toThrow('adjustment_fixed');
    await expect(change(fixtures.expense({ id: feeId }))).rejects.toThrow('fee_follows_transfer');
    await expect(change(fixtures.expense({ id: 'none' }))).rejects.toThrow('record_not_found');
    await data.database.run("UPDATE records SET deleted_at = 1, deleted_date = '2026-12-21'");
    await expect(change(fixtures.expense())).rejects.toThrow('record_not_found');
  });

  it('CAT-2: has the checks of a new record, and an error keeps the record', async () => {
    await saveRecord(data, fixtures.expense());
    await expect(
      change(fixtures.expense({ amount: rupiah(0), name: ' ', categoryId: null })),
    ).rejects.toHaveProperty('problems', {
      amount: 'not_positive',
      name: 'empty',
      category: 'missing',
    });
    await expect(
      change(fixtures.expense({ date: parseLocalDate('2026-12-22') })),
    ).rejects.toHaveProperty('problems.date', 'after_today');
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi', amount: rupiah(18_000) });
  });

  it('TGL-1: a record of "tomorrow" keeps its day after a change of the time zone', async () => {
    const tomorrow = parseLocalDate('2026-12-22');
    data.setNow('2026-12-22T00:30:00+09:00');
    data.setTimeZone('Asia/Jayapura');
    await saveRecord(data, fixtures.expense({ date: tomorrow }));
    data.setTimeZone('Asia/Jakarta');
    await change(fixtures.expense({ date: tomorrow, name: 'Teh', amount: rupiah(20_000) }));
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Teh', date: tomorrow });
    await expect(
      change(fixtures.expense({ date: parseLocalDate('2026-12-23') })),
    ).rejects.toHaveProperty('problems.date', 'after_today');
  });

  it('PRD 4.4: a move to an earlier date keeps the balance', async () => {
    await fixtures.addWallet('new', 100_000, { openingDate: today });
    const input = { walletId: 'new', amount: rupiah(25_500) };
    await saveRecord(data, fixtures.expense(input));
    const earlier = fixtures.expense({ ...input, date: parseLocalDate('2026-12-19') });
    await expect(change(earlier)).rejects.toHaveProperty('code', 'date_before_opening_balance');
    await change({ ...earlier, movesOpeningBalance: true });
    expect(await fixtures.wallet('new')).toMatchObject({
      openingBalance: rupiah(100_000),
      openingDate: '2026-12-19',
      balance: rupiah(74_500),
    });
  });

  describe('an archived wallet', () => {
    beforeEach(async () => {
      await fixtures.addWallet('daily', 18_000);
      await saveRecord(data, fixtures.expense({ walletId: 'daily' }));
      await archive('daily');
    });

    it('decision 72: is active again when it gets a balance', async () => {
      const input = fixtures.expense({ walletId: 'daily', amount: rupiah(10_000) });
      expect(await change(input)).toHaveProperty('activated', [
        { id: 'daily', name: 'daily', type: 'cash', balance: rupiah(8_000) },
      ]);
      expect(await fixtures.wallet('daily')).toMatchObject({ isArchived: false });
      expect(await change(fixtures.expense({ walletId: 'daily' }))).toHaveProperty('activated', []);
      expect(await fixtures.wallet('daily')).toMatchObject({
        isArchived: false,
        balance: rupiah(0),
      });
    });

    it('is active again when its record goes to a different wallet', async () => {
      expect(await change(fixtures.expense())).toMatchObject({
        activated: [{ id: 'daily', balance: rupiah(18_000) }],
      });
    });

    it('stays archived when only the name changes', async () => {
      expect(await change(fixtures.expense({ walletId: 'daily', name: 'Teh' }))).toHaveProperty(
        'activated',
        [],
      );
      expect(await fixtures.wallet('daily')).toMatchObject({ isArchived: true });
    });

    it('cannot be the new wallet of a record', async () => {
      await saveRecord(data, fixtures.income());
      await expect(change(fixtures.income({ walletId: 'daily' }))).rejects.toThrow(
        'wallet_archived',
      );
    });

    it('UMUM-5: an error in the activation changes nothing', async () => {
      await data.database.run(`CREATE TRIGGER stop_wallet BEFORE UPDATE ON wallets
        BEGIN SELECT RAISE(ABORT, 'stopped'); END`);
      await expect(change(fixtures.expense())).rejects.toThrow();
      expect(await getRecord(data, 'coffee')).toMatchObject({ wallet: { id: 'daily' } });
    });
  });

  it('keeps an archived category, and refuses a different archived category', async () => {
    await saveRecord(data, fixtures.expense());
    await archiveCategory(data, fixtures.category('food'));
    await archiveCategory(data, fixtures.category('house'));
    await change(fixtures.expense({ name: 'Teh' }));
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Teh' });
    await expect(
      change(fixtures.expense({ categoryId: fixtures.category('house') })),
    ).rejects.toThrow('category_archived');
  });
});
