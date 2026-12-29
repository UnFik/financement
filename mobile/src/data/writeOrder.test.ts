import { type BuiltInNames, builtInIcons } from '@/data/categories/builtInCategories';
import { addCategory, listCategories } from '@/data/categories/categoryRepository';
import { addFavorite, listFavorites } from '@/data/favorites/favoriteRepository';
import { getDefaultWallets } from '@/data/records/defaultWallets';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { listRecords } from '@/data/records/recordList';
import { saveRecord } from '@/data/records/recordRepository';
import { deleteRecord, listDeletedRecords } from '@/data/records/trash';
import { listWallets } from '@/data/wallets/walletRepository';
import { createTestData } from '@/test/createTestData';
import { rupiah } from '@/domain/money';

const names = ['b', 'd', 'a', 'c'];
const fixedNames = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };
const builtInNames: BuiltInNames = builtInIcons;
const equalDates = [
  'UPDATE wallets SET created_at = 1',
  'UPDATE categories SET created_at = 1',
  'UPDATE categories SET position = 50 WHERE built_in_key IS NULL',
  'UPDATE favorites SET last_used_at = 1',
  'UPDATE records SET created_at = 1',
  'UPDATE records SET deleted_at = 1 WHERE deleted_at IS NOT NULL',
];

async function listsAfterWrites(order: readonly string[]) {
  const data = await createTestData();
  const fixtures = await createRecordFixtures(data);
  for (const name of order) await fixtures.addWallet(`wallet ${name}`, 1_000_000);
  for (const name of order) {
    const wallets = { walletId: `wallet ${name}`, destinationWalletId: `wallet ${name}2` };
    await fixtures.addWallet(wallets.destinationWalletId, 0);
    await addCategory(
      data,
      { id: `category ${name}`, type: 'expense', name: `Contoh ${name}`, icon: 'other' },
      builtInNames,
    );
    await addFavorite(data, { id: `favorite ${name}`, type: 'expense', name: `Contoh ${name}` });
    await saveRecord(data, fixtures.expense({ id: `expense ${name}`, walletId: wallets.walletId }));
    await saveRecord(
      data,
      fixtures.transfer({ id: `transfer ${name}`, fee: rupiah(2_500), ...wallets }),
    );
    await saveRecord(data, fixtures.expense({ id: `old ${name}`, walletId: wallets.walletId }));
    await deleteRecord(data, `old ${name}`);
  }
  for (const source of equalDates) await data.database.run(source);
  const { days } = await listRecords(data, {}, fixedNames);
  const deleted = await listDeletedRecords(data);
  const { expense } = await listCategories(data);
  const lists = {
    wallets: (await listWallets(data)).map(({ id }) => id),
    categories: expense.map(({ id }) => id),
    favorites: (await listFavorites(data)).expense.map(({ id }) => id),
    records: days.flatMap(({ records }) =>
      records.map(({ record }) => ('transferId' in record ? record.transferId : record.id)),
    ),
    deleted: deleted.map(({ record }) => record.id),
    defaultWallets: await getDefaultWallets(data),
  };
  await data.database.close();
  return lists;
}

describe('order of equal dates', () => {
  it('PRD 4.4: two databases with a different order of writes show the same lists', async () => {
    const lists = await listsAfterWrites(names);
    expect(lists.wallets).toHaveLength(8);
    expect(lists.records).toHaveLength(12);
    expect(lists.deleted).toEqual(['old d', 'old c', 'old b', 'old a']);
    expect(await listsAfterWrites([...names].reverse())).toEqual(lists);
  });
});
