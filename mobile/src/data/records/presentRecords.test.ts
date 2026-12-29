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
      found.push(...plan.filter(({ detail }) => /^SCAN (records|record|r|shown)\b/.test(detail)));
    }
    return found;
  };
  return { data, fullScans };
}

describe('the reads of the present records', () => {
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
