import { listBudgetRecords } from '@/data/budgets/periodBudgets';
import { countRecords } from '@/data/server/accountRepository';
import { listWallets } from '@/data/wallets/walletRepository';
import { getWalletCalculation } from '@/data/wallets/walletTotals';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { createBudgetFixtures, currentStart, type BudgetFixtures } from '@/test/budgetFixtures';
import { getDefaultWallets } from './defaultWallets';
import { listRecords } from './recordList';
import { getRecord, saveRecord } from './recordRepository';
import { getOldestRecordDate, getPeriodTotals, getWalletTotals, hasRecords } from './recordTotals';

const month = periodOf(currentStart, 1);
const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };

describe('a payment that does not count', () => {
  let budgets: BudgetFixtures;

  const sums = async () => ({
    wallets: (await listWallets(budgets.data)).map(({ id, balance }) => [id, balance]),
    bank: await getWalletCalculation(budgets.data, 'bank'),
    month: await getPeriodTotals(budgets.data, month),
    bankMonth: await getWalletTotals(budgets.data, 'bank', month),
    budgets: (await budgets.read()).total,
    defaults: await getDefaultWallets(budgets.data),
    listTotal: (await listRecords(budgets.data, {}, names)).total,
    dayTotals: (await listRecords(budgets.data, {}, names)).days.map(({ total }) => total),
  });

  const link = (recordId: string, isCounted = 0) =>
    budgets.data.database.run(
      `INSERT INTO bill_payments (id, bill_id, due_key, record_id, known, created_at, is_counted)
       VALUES (?, 'bill', '2026-12', ?, '[]', 1, ?)`,
      [`payment-${recordId}`, recordId, isCounted],
    );

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 100_000);
    await budgets.addWallet('bank', 500_000);
    await budgets.limit('food', 200_000);
    await saveRecord(budgets.data, budgets.expense());
    await budgets.data.database.run(
      `INSERT INTO bills (id, terms, made_category, created_at, updated_at)
       VALUES ('bill', '[{"from":"2026-12","first":"2026-12","day":20,"kind":"monthly","name":"Sewa","is_changing":false,"amount":100,"category_id":null,"adds_to_limit":false,"reminder":null}]', 0, 1, 1)`,
    );
  });

  const payByExpense = async () => {
    budgets.data.setNow('2026-12-21T08:00:00.000Z');
    await saveRecord(budgets.data, budgets.expense({ id: 'paid', walletId: 'bank', name: 'Sewa' }));
  };
  const payByTransfer = async () => {
    budgets.data.setNow('2026-12-21T09:00:00.000Z');
    await saveRecord(budgets.data, budgets.transfer({ id: 'moved', fee: rupiah(2_500) }));
  };

  it('TAG-2: changes no balance, total, budget or default wallet', async () => {
    const before = await sums();
    await payByExpense();
    await payByTransfer();
    const counted = await sums();
    await link('paid');
    await link('moved');
    const after = await sums();

    expect(after).toEqual(before);
    for (const key of ['wallets', 'bank', 'month', 'bankMonth', 'budgets', 'defaults'] as const) {
      expect(counted[key]).not.toEqual(before[key]);
    }
    expect(counted.listTotal).not.toEqual(before.listTotal);
    expect(counted.dayTotals).not.toEqual(before.dayTotals);
  });

  it('TAG-2: stays in the list, the pages, the detail and the number of records', async () => {
    await payByExpense();
    await payByTransfer();
    await link('paid');
    await link('moved');
    const idsOf = async (filter: Parameters<typeof listRecords>[1]) =>
      (await listRecords(budgets.data, filter, names)).days
        .flatMap(({ records }) => records)
        .map(({ record, isCounted }) => [record.id, isCounted]);

    const all = await idsOf({});
    expect(all).toHaveLength(4);
    expect(all).toContainEqual(['paid', false]);
    expect(all).toContainEqual(['moved', false]);
    expect(all).toContainEqual(['coffee', true]);
    expect(all.filter(([, isCounted]) => !isCounted)).toHaveLength(3);
    expect(await idsOf({ walletId: 'bank' })).toHaveLength(3);
    expect(await idsOf({ categoryId: budgets.category('food') })).toContainEqual(['paid', false]);
    expect((await getRecord(budgets.data, 'paid'))?.id).toBe('paid');
    expect((await getRecord(budgets.data, 'moved'))?.id).toBe('moved');
    const rows = await listBudgetRecords(budgets.data, budgets.category('food'), currentStart);
    expect(rows.records.map(({ record, isCounted }) => [record.id, isCounted])).toEqual([
      ['paid', false],
      ['coffee', true],
    ]);
    expect(await countRecords(budgets.data)).toBe(3);
  });

  it('TAG-2: keeps each row that has no transfer in the sums', async () => {
    await payByExpense();
    await link('paid');
    const rows = await budgets.data.database.all<{ name: string | null }>(
      'SELECT name FROM present_records WHERE transfer_id IS NULL',
    );
    expect(rows).toHaveLength(1);
  });

  it('TAG-2: a counted payment is in the sums as each other record', async () => {
    await payByExpense();
    const before = await sums();
    await link('paid', 1);
    expect(await sums()).toEqual(before);
  });

  it('TAG-2: a phone with only such a payment still has a record to show', async () => {
    await budgets.data.database.run("DELETE FROM records WHERE id = 'coffee'");
    await payByExpense();
    await link('paid');
    expect(await hasRecords(budgets.data)).toBe(true);
    expect(await getOldestRecordDate(budgets.data)).toBe('2026-12-21');
  });
});
