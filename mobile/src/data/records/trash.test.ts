import { archiveCategory } from '@/data/categories/categoryRepository';
import { changeWallet } from '@/data/wallets/walletRepository';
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
import { deleteRecord, listDeletedRecords, removeExpiredRecords, restoreRecord } from './trash';

const today = parseLocalDate('2026-12-21');
const december = periodOf(today, 1);
const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };

describe('trash', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const archive = (id: string) =>
    data.database.run('UPDATE wallets SET archived_at = 1 WHERE id = ?', [id]);
  const setDay = (day: string) => data.setNow(`${day}T09:00:00+07:00`);
  const numbers = async () => ({
    cash: await fixtures.balanceOf('cash'),
    bank: await fixtures.balanceOf('bank'),
    totals: await getPeriodTotals(data, december),
    list: await listRecords(data, {}, names),
  });

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 200_000);
    await fixtures.addWallet('bank', 1_000_000);
  });

  it('CAT-6: a restore gives the same numbers as before the deletion', async () => {
    await saveRecord(data, fixtures.expense({ id: 'lunch', amount: rupiah(32_000) }));
    await saveRecord(data, fixtures.expense());
    const before = await numbers();
    expect(await deleteRecord(data, 'coffee')).toHaveProperty('activated', []);
    expect(await numbers()).toMatchObject({
      cash: rupiah(168_000),
      totals: { moneyOut: rupiah(32_000) },
      list: { count: 1 },
    });
    expect(await getRecord(data, 'coffee')).toBeNull();
    expect(await listDeletedRecords(data)).toMatchObject([
      { record: { name: 'Kopi', amount: rupiah(18_000) }, deletedDate: today, daysLeft: 30 },
    ]);
    expect(await restoreRecord(data, 'coffee')).toHaveProperty('activated', []);
    expect(await numbers()).toEqual(before);
    expect(await listDeletedRecords(data)).toEqual([]);
  });

  it('CAT-6: a transfer and its fee move as one event', async () => {
    await saveRecord(data, fixtures.transfer({ fee: rupiah(2_500) }));
    const before = await numbers();
    expect(before.bank).toEqual(rupiah(947_500));
    await deleteRecord(data, 'transfer');
    expect(await numbers()).toMatchObject({
      bank: rupiah(1_000_000),
      cash: rupiah(200_000),
      totals: { moneyOut: rupiah(0) },
      list: { count: 0 },
    });
    expect(await listDeletedRecords(data)).toMatchObject([
      { record: { kind: 'transfer', amount: rupiah(50_000), fee: rupiah(2_500) } },
    ]);
    await restoreRecord(data, 'transfer');
    expect(await numbers()).toEqual(before);
  });

  it('deletes and restores a split expense, an income and an adjustment', async () => {
    const parts = [
      { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
      { categoryId: fixtures.category('house'), amount: rupiah(30_000) },
    ];
    await saveRecord(data, fixtures.expense({ amount: rupiah(100_000), parts }));
    await saveRecord(data, fixtures.income());
    await saveAdjustment(data, {
      id: 'fix',
      walletId: 'cash',
      shownRealBalance: rupiah(140_000),
    });
    const before = await numbers();
    for (const id of ['coffee', 'salary', 'fix']) await deleteRecord(data, id);
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(200_000));
    expect((await listDeletedRecords(data)).map(({ record }) => record)).toMatchObject([
      { kind: 'adjustment', realBalance: rupiah(140_000) },
      { kind: 'income' },
      { kind: 'split', parts: [{}, {}] },
    ]);
    for (const id of ['fix', 'coffee', 'salary']) await restoreRecord(data, id);
    expect(await numbers()).toEqual(before);
  });

  it('UMUM-5: stores the time and the values of a deletion and a restore', async () => {
    await saveRecord(data, fixtures.expense());
    await deleteRecord(data, 'coffee');
    await restoreRecord(data, 'coffee');
    expect((await listHistory(data, 'record', 'coffee')).slice(1)).toMatchObject([
      { valueBefore: { deleted_at: null }, valueAfter: { deleted_date: today } },
      { valueBefore: { deleted_date: today }, valueAfter: { deleted_at: null } },
    ]);
  });

  it('CAT-8: a second deletion or restore changes nothing', async () => {
    await saveRecord(data, fixtures.expense());
    await Promise.all([deleteRecord(data, 'coffee'), deleteRecord(data, 'coffee')]);
    await Promise.all([restoreRecord(data, 'coffee'), restoreRecord(data, 'coffee')]);
    expect(await listHistory(data, 'record', 'coffee')).toHaveLength(3);
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(182_000));
  });

  it('shows the newest deletion first, with the local days that are left', async () => {
    for (const [id, day] of [
      ['fuel', '2026-12-14'],
      ['parking', '2026-12-18'],
      ['coffee', '2026-12-21'],
    ] as const) {
      setDay(day);
      await saveRecord(data, fixtures.expense({ id, date: parseLocalDate(day) }));
      await deleteRecord(data, id);
    }
    const rows = async () =>
      (await listDeletedRecords(data)).map(({ record, daysLeft }) => [record.id, daysLeft]);
    expect(await rows()).toEqual([
      ['coffee', 30],
      ['parking', 27],
      ['fuel', 23],
    ]);
    setDay('2026-12-10');
    expect((await rows())[0]).toEqual(['coffee', 30]);
  });

  it('CAT-6: day 30 removes the record, its fee, its parts and its history', async () => {
    await saveRecord(data, fixtures.transfer({ id: 'old', fee: rupiah(2_500) }));
    await changeRecord(data, fixtures.transfer({ id: 'old' }));
    await changeRecord(data, fixtures.transfer({ id: 'old', fee: rupiah(1_000) }));
    await deleteRecord(data, 'old');
    await saveRecord(data, fixtures.expense());
    setDay('2027-01-19');
    await removeExpiredRecords(data);
    expect(await listDeletedRecords(data)).toMatchObject([{ daysLeft: 1 }]);
    const before = await numbers();
    setDay('2027-01-20');
    expect(await listDeletedRecords(data)).toEqual([]);
    await expect(restoreRecord(data, 'old')).rejects.toThrow('record_not_found');
    await removeExpiredRecords(data);
    expect(await data.database.all('SELECT id FROM records')).toEqual([{ id: 'coffee' }]);
    expect(
      await data.database.all("SELECT entity_id FROM change_log WHERE entity = 'record'"),
    ).toEqual([{ entity_id: 'coffee' }]);
    expect(await numbers()).toEqual(before);
    await expect(restoreRecord(data, 'old')).rejects.toThrow('record_not_found');
  });

  it('refuses a fee and an unknown record', async () => {
    await saveRecord(data, fixtures.transfer({ fee: rupiah(2_500) }));
    const fee = await data.database.first<{ id: string }>(
      'SELECT id FROM records WHERE transfer_id IS NOT NULL',
    );
    await expect(deleteRecord(data, fee?.id ?? '')).rejects.toThrow('fee_follows_transfer');
    await expect(deleteRecord(data, 'none')).rejects.toThrow('record_not_found');
  });

  it('keeps an archived category at a restore', async () => {
    await saveRecord(data, fixtures.expense());
    await deleteRecord(data, 'coffee');
    await archiveCategory(data, fixtures.category('food'));
    await restoreRecord(data, 'coffee');
    expect(await getRecord(data, 'coffee')).toMatchObject({ category: { builtInKey: 'food' } });
  });

  it('decision 72: a deletion that gives an archived wallet a balance activates it', async () => {
    await fixtures.addWallet('daily', 18_000);
    await saveRecord(data, fixtures.expense({ walletId: 'daily' }));
    await archive('daily');
    expect(await deleteRecord(data, 'coffee')).toHaveProperty('activated', [
      { id: 'daily', name: 'daily', type: 'cash', balance: rupiah(18_000) },
    ]);
    expect(await fixtures.wallet('daily')).toMatchObject({ isArchived: false });
    expect(await restoreRecord(data, 'coffee')).toHaveProperty('activated', []);
    expect(await fixtures.wallet('daily')).toMatchObject({ isArchived: false });
  });

  it('decision 72: a restore that gives an archived wallet a balance activates it', async () => {
    await fixtures.addWallet('daily', 0);
    await saveRecord(data, fixtures.income({ walletId: 'daily' }));
    await deleteRecord(data, 'salary');
    await archive('daily');
    expect(await restoreRecord(data, 'salary')).toMatchObject({
      activated: [{ id: 'daily', balance: rupiah(50_000) }],
    });
  });

  it('decision 73: a restore moves the balance date back and keeps the opening balance', async () => {
    const wallet = { id: 'daily', name: 'daily', type: 'cash' as const };
    await fixtures.addWallet('daily', 100_000);
    const date = parseLocalDate('2026-12-19');
    await saveRecord(data, fixtures.expense({ walletId: 'daily', amount: rupiah(25_500), date }));
    await deleteRecord(data, 'coffee');
    await changeWallet(data, {
      ...wallet,
      shownOpeningBalance: rupiah(100_000),
      openingDate: today,
    });
    await restoreRecord(data, 'coffee');
    expect(await fixtures.wallet('daily')).toMatchObject({
      openingBalance: rupiah(100_000),
      openingDate: date,
      balance: rupiah(74_500),
    });
  });

  it('UMUM-5: an error in a deletion changes nothing', async () => {
    await saveRecord(data, fixtures.transfer({ fee: rupiah(2_500) }));
    await data.database.run(`CREATE TRIGGER stop_fee BEFORE UPDATE ON records
      WHEN NEW.transfer_id IS NOT NULL BEGIN SELECT RAISE(ABORT, 'stopped'); END`);
    await expect(deleteRecord(data, 'transfer')).rejects.toThrow();
    expect(await listDeletedRecords(data)).toEqual([]);
    expect(await fixtures.balanceOf('bank')).toEqual(rupiah(947_500));
  });
});
