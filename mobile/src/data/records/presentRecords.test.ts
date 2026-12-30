import { listWallets } from '@/data/wallets/walletRepository';
import { getWalletCalculation } from '@/data/wallets/walletTotals';
import type { SqlValue } from '@/data/database/types';
import { parseLocalDate } from '@/domain/localDate';
import { periodOf } from '@/domain/period';
import { createTestData } from '@/test/createTestData';
import { createNodeDriver } from '@/test/nodeDriver';
import { createRecordFixtures } from './recordFixtures';
import { listRecords } from './recordList';
import { getPeriodTotals, getWalletTotals } from './recordTotals';

const month = periodOf(parseLocalDate('2026-12-15'), 1);
const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };

async function watchedData() {
  const driver = createNodeDriver();
  const queries: [string, readonly SqlValue[]][] = [];
  const data = await createTestData(undefined, {
    ...driver,
    first: <Row>(source: string, params: readonly SqlValue[] = []) => {
      queries.push([source, params]);
      return driver.first<Row>(source, params);
    },
    all: <Row>(source: string, params: readonly SqlValue[] = []) => {
      queries.push([source, params]);
      return driver.all<Row>(source, params);
    },
  });
  const records = await createRecordFixtures(data);
  await records.addWallet('cash', 100_000);
  const fullScans = async (read: () => Promise<unknown>) => {
    queries.length = 0;
    await read();
    const found = [];
    for (const [source, params] of [...queries]) {
      const plan = await driver.all<{ detail: string }>(`EXPLAIN QUERY PLAN ${source}`, params);
      found.push(
        ...plan.filter(({ detail }) => /^SCAN (records|record|r|shown|fee)\b/.test(detail)),
      );
    }
    return found;
  };
  return { data, driver, fullScans };
}

describe('the reads of the present records', () => {
  it('PRD 4.4: keeps the index with 5,000 records, 10 wallets and uncounted payments', async () => {
    const { data, driver, fullScans } = await watchedData();
    const records = await createRecordFixtures(data);
    for (let wallet = 1; wallet < 10; wallet += 1) await records.addWallet(`w${wallet}`, 100_000);
    await driver.execute(`
      WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5000)
      INSERT INTO records (id, type, name, amount, currency, wallet_id, category_id, local_date,
        time_zone, created_at, updated_at)
      SELECT 'r' || i, 'income', 'Gaji', 1000, 'IDR',
        CASE i % 10 WHEN 0 THEN 'cash' ELSE 'w' || (i % 10) END,
        (SELECT id FROM categories WHERE type = 'income' LIMIT 1),
        date('2026-12-31', '-' || (i % 365) || ' days'), 'Asia/Jakarta', i, i FROM n;
      INSERT INTO bills (id, terms, made_category, created_at, updated_at)
        VALUES ('bill', '{}', 0, 1, 1);
      INSERT INTO bill_payments (id, bill_id, due_key, record_id, known, created_at, is_counted)
        SELECT 'payment-' || id, 'bill', '2026-12', id, '{}', 1, 0 FROM records
        ORDER BY local_date DESC LIMIT 200;`);

    expect(await fullScans(() => listWallets(data))).toEqual([]);
    expect(await fullScans(() => getWalletCalculation(data, 'cash'))).toEqual([]);
    expect(await fullScans(() => getPeriodTotals(data, month))).toEqual([]);
    expect(await fullScans(() => getWalletTotals(data, 'cash', month))).toEqual([]);
    expect(await fullScans(() => listRecords(data, { period: month }, names))).toEqual([]);
  });

  it('PRD 4.4: reads the balances without a full scan of the records', async () => {
    const { data, fullScans } = await watchedData();
    expect(await fullScans(() => listWallets(data))).toEqual([]);
    expect(await fullScans(() => getWalletCalculation(data, 'cash'))).toEqual([]);
  });

  it('PRD 4.4: reads the totals of a month without a full scan of the records', async () => {
    const { data, fullScans } = await watchedData();
    expect(await fullScans(() => getPeriodTotals(data, month))).toEqual([]);
    expect(await fullScans(() => getWalletTotals(data, 'cash', month))).toEqual([]);
  });

  it('PRD 4.4: reads the list of a month without a full scan of the records', async () => {
    const { data, fullScans } = await watchedData();
    expect(await fullScans(() => listRecords(data, { period: month }, names))).toEqual([]);
  });
});
