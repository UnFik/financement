import { addBuiltInCategories, addCategory } from '@/data/categories/categoryRepository';
import { addFavorite, deleteFavorite } from '@/data/favorites/favoriteRepository';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { changeRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { archiveWallet, createWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createFailingDriver } from '@/test/failingDriver';
import { countUnsent } from './outbox';
import { testNames } from './testNames';

let data: TestData;
let fixtures: RecordFixtures;
let failAfter: (calls: number) => void;

const joinCopy = () =>
  data.database.run(
    `INSERT INTO sync_state
       (id, state, copy_id, phone_id, phone_name, sign_secret, box_secret, is_joined)
     VALUES (1, 'active', 'copy', 'phone', 'Pixel', 'a', 'b', 1)`,
  );
const queued = async () =>
  (
    await data.database.all<{ type: string; item_id: string }>(
      `SELECT type, item_id FROM sync_outbox
       UNION ALL SELECT type, item_id FROM sync_sent ORDER BY type, item_id`,
    )
  ).map(({ type, item_id }) => `${type} ${item_id}`);

beforeEach(async () => {
  const failing = createFailingDriver();
  failAfter = failing.failAfter;
  data = await createTestData(undefined, failing.driver);
  fixtures = await createRecordFixtures(data);
  await fixtures.addWallet('cash', 200_000);
  await fixtures.addWallet('bank', 1_000_000, { type: 'bank' });
  await fixtures.addWallet('empty', 0);
});

type Write = () => Promise<unknown>;
const withdrawal = () => fixtures.transfer({ fee: rupiah(2_500) });
const nothing: Write = async () => undefined;
const writes: Record<string, [prepare: Write, write: Write, items: readonly string[]]> = {
  'a new wallet': [
    nothing,
    () =>
      createWallet(data, {
        id: 'savings',
        name: 'Tabungan',
        type: 'bank',
        shownOpeningBalance: rupiah(75_000),
        openingDate: parseLocalDate('2026-12-20'),
      }),
    ['wallet savings'],
  ],
  'the archive of a wallet': [nothing, () => archiveWallet(data, 'empty'), ['wallet empty']],
  'a new category': [
    nothing,
    () =>
      addCategory(
        data,
        { id: 'sport', type: 'expense', name: 'Olahraga', icon: 'sport' },
        testNames,
      ),
    ['category sport'],
  ],
  'a transfer with a fee': [nothing, () => saveRecord(data, withdrawal()), ['record transfer']],
  'the change of only the fee': [
    () => saveRecord(data, withdrawal()),
    () => changeRecord(data, fixtures.transfer({ fee: rupiah(5_000) })),
    ['record transfer'],
  ],
  'a transfer that loses its fee': [
    () => saveRecord(data, withdrawal()),
    () => changeRecord(data, fixtures.transfer()),
    ['record transfer'],
  ],
  'a record in the trash': [
    () => saveRecord(data, fixtures.expense({ id: 'coffee' })),
    () => deleteRecord(data, 'coffee'),
    ['record coffee'],
  ],
  'a new favorite': [
    nothing,
    () => addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' }),
    ['favorite coffee'],
  ],
  'the deletion of a favorite': [
    async () => {
      await addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' });
      await data.database.run(
        `INSERT INTO sync_versions
           (change_id, type, item_id, phone_id, number, parents, kind, is_only_use)
         VALUES ('change', 'favorite', 'coffee', 'other', 1, '[]', 'kept', 0)`,
      );
    },
    () => deleteFavorite(data, 'coffee'),
    ['favorite coffee'],
  ],
};

it.each(Object.entries(writes))(
  'SINK-1: %s puts its item in the queue, and a failed write leaves no row',
  async (_, [prepare, write, items]) => {
    await prepare();
    await joinCopy();
    let calls = 0;
    const attempt = () => {
      failAfter(calls);
      return write().then(
        () => null,
        (error: Error) => error.message,
      );
    };
    while ((await attempt()) !== null) {
      failAfter(Infinity);
      expect(await queued()).toEqual([]);
      calls += 1;
    }
    failAfter(Infinity);
    expect(calls).toBeGreaterThanOrEqual(4);
    expect(await queued()).toEqual(items);
  },
);

it('SINK-1: an app without a copy collects nothing', async () => {
  await data.database.run('DELETE FROM categories');
  await addBuiltInCategories(data);
  await saveRecord(data, fixtures.expense());
  expect(await queued()).toEqual([]);
  await joinCopy();
  await data.database.run('UPDATE sync_state SET is_joined = 0');
  await saveRecord(data, withdrawal());
  expect(await queued()).toEqual([]);
});

it('SINK-2: an item with two changes counts one time', async () => {
  await joinCopy();
  await saveRecord(data, withdrawal());
  await deleteRecord(data, 'transfer');
  expect(await countUnsent(data.database)).toBe(1);
  await data.database.run(
    `INSERT INTO sync_sent (number, change_id, type, item_id, removes, state, content)
     VALUES (1, 'change', 'record', 'transfer', '[]', 'ready', '{}'),
            (2, 'other', 'record', 'coffee', '[]', 'ready', '{}'),
            (3, 'phone', 'phone', 'phone', '[]', 'ready', '{}')`,
  );
  expect(await countUnsent(data.database)).toBe(2);
});

it('SINK-1: the deletion of a favorite that no other phone has sends nothing', async () => {
  await joinCopy();
  await addFavorite(data, { id: 'coffee', type: 'expense', name: 'Kopi' });
  expect(await queued()).toEqual(['favorite coffee']);
  await deleteFavorite(data, 'coffee');
  expect(await queued()).toEqual([]);
});
