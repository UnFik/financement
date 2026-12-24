import type { PartInput } from '@/data/types';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { listHistory } from './history';
import { createRecordFixtures, type RecordFixtures } from './recordFixtures';
import { getRecord, saveRecord } from './recordRepository';

describe('split records', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const part = (key: 'food' | 'house' | 'health', whole: number): PartInput => ({
    categoryId: fixtures.category(key),
    amount: rupiah(whole),
  });
  const save = (...parts: PartInput[]) =>
    saveRecord(data, fixtures.expense({ amount: rupiah(100_000), name: 'Belanja', parts }));

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 250_000);
  });

  it('R-4.1: saves each part exactly and changes the balance one time', async () => {
    await save(part('food', 70_000), part('house', 30_000));
    expect(await getRecord(data, 'coffee')).toMatchObject({
      kind: 'split',
      amount: rupiah(100_000),
      parts: [
        { amount: rupiah(70_000), category: { builtInKey: 'food' } },
        { amount: rupiah(30_000), category: { builtInKey: 'house' } },
      ],
    });
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(150_000));
    expect((await listHistory(data, 'record', 'coffee'))[0]?.valueAfter).toMatchObject({
      parts: [{ amount: 7_000_000 }, { amount: 3_000_000 }],
    });
  });

  it.each([
    ['one category', 'too_few', () => [part('food', 100_000)]],
    [
      'the same category two times',
      'category_twice',
      () => [part('food', 70_000), part('food', 30_000)],
    ],
    ['a part of Rp 0', 'not_positive', () => [part('food', 100_000), part('house', 0)]],
    [
      'Rp 10.000 that is left',
      'sum_different',
      () => [part('food', 70_000), part('house', 20_000)],
    ],
    ['Rp 1 that is left', 'sum_different', () => [part('food', 70_000), part('house', 29_999)]],
    ['Rp 1 too much', 'sum_different', () => [part('food', 70_000), part('house', 30_001)]],
  ])('R-4.2: refuses %s', async (_name, problem, parts) => {
    await expect(save(...parts())).rejects.toHaveProperty('problems', { parts: problem });
    expect(await getRecord(data, 'coffee')).toBeNull();
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(250_000));
  });

  it('refuses an archived category in a part', async () => {
    await data.database.run('UPDATE categories SET archived_at = 1 WHERE id = ?', [
      fixtures.category('house'),
    ]);
    await expect(save(part('food', 70_000), part('house', 30_000))).rejects.toThrow(
      'category_archived',
    );
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(250_000));
  });
});
