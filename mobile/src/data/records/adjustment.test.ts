import { getWalletCalculation } from '@/data/wallets/walletTotals';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { createTestData, type TestData } from '@/test/createTestData';
import { saveAdjustment } from './adjustment';
import { createRecordFixtures, type RecordFixtures } from './recordFixtures';
import { getRecord, saveRecord } from './recordRepository';
import { getPeriodTotals, getWalletTotals } from './recordTotals';

const today = parseLocalDate('2026-12-21');
const month = periodOf(today, 1);

describe('saveAdjustment', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const adjust = (whole: number, walletId = 'cash', id = 'adjustment') =>
    saveAdjustment(data, { id, walletId, shownRealBalance: rupiah(whole) });

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 1_450_000);
  });

  it.each([
    ['lower', 1_440_000, -10_000],
    ['higher', 1_460_000, 10_000],
    ['zero', 0, -1_450_000],
  ])('PRD 4.4: a %s real balance gives the real balance', async (_name, real, difference) => {
    await adjust(real);
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(real));
    expect(await getRecord(data, 'adjustment')).toMatchObject({
      kind: 'adjustment',
      amount: rupiah(difference),
      date: today,
      wallet: { id: 'cash' },
      recordedBalance: rupiah(1_450_000),
      realBalance: rupiah(real),
    });
  });

  it('keeps the two balances of the first save after more records', async () => {
    await adjust(1_440_000);
    await saveRecord(data, fixtures.expense());
    await adjust(1_000_000, 'cash', 'second');
    expect(await getRecord(data, 'adjustment')).toMatchObject({
      recordedBalance: rupiah(1_450_000),
      realBalance: rupiah(1_440_000),
    });
  });

  it('keeps the two balances without the history', async () => {
    await adjust(1_440_000);
    await data.database.run('DELETE FROM change_log');
    expect(await getRecord(data, 'adjustment')).toMatchObject({
      recordedBalance: rupiah(1_450_000),
      realBalance: rupiah(1_440_000),
    });
  });

  it('makes no record for a difference of Rp 0', async () => {
    await adjust(1_450_000);
    expect(await getRecord(data, 'adjustment')).toBeNull();
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(1_450_000));
  });

  it('is not in the totals of a month or of a wallet', async () => {
    await saveRecord(data, fixtures.income({ amount: rupiah(5_000_000) }));
    await saveRecord(data, fixtures.expense({ amount: rupiah(50_000) }));
    const totals = { moneyIn: rupiah(5_000_000), moneyOut: rupiah(50_000) };
    await adjust(6_390_000);
    expect(await getPeriodTotals(data, month)).toEqual(totals);
    expect(await getWalletTotals(data, 'cash', month)).toEqual(totals);
    expect(await getWalletCalculation(data, 'cash')).toMatchObject({
      adjustments: rupiah(-10_000),
      balance: rupiah(6_390_000),
    });
  });

  it('uses the owed amount of a credit card', async () => {
    await fixtures.addWallet('card', 500_000, { type: 'credit_card' });
    await adjust(550_000, 'card');
    expect(await fixtures.balanceOf('card')).toEqual(rupiah(-550_000));
    expect(await getRecord(data, 'adjustment')).toMatchObject({ amount: rupiah(-50_000) });
  });

  it('CAT-8: two saves with one id make one record', async () => {
    await Promise.all([adjust(1_440_000), adjust(1_440_000)]);
    expect(await data.database.all('SELECT id FROM records')).toHaveLength(1);
  });

  it('refuses an archived wallet, an unknown wallet and an amount above the limit', async () => {
    await expect(adjust(0, 'unknown')).rejects.toThrow('wallet_not_found');
    await expect(adjust(1_000_000_000_000)).rejects.toHaveProperty('problems.amount', 'too_large');
    await data.database.run("UPDATE wallets SET archived_at = 1 WHERE id = 'cash'");
    await expect(adjust(0)).rejects.toThrow('wallet_archived');
  });

  it('gives the real balance when a time zone puts the current day before the balance date', async () => {
    await fixtures.addWallet('new', 100_000, { openingDate: today });
    data.setNow('2026-12-21T01:00:00+07:00');
    data.setTimeZone('America/New_York');
    await adjust(90_000, 'new');
    expect(await fixtures.wallet('new')).toMatchObject({
      openingBalance: rupiah(100_000),
      openingDate: '2026-12-20',
      balance: rupiah(90_000),
    });
  });
});
