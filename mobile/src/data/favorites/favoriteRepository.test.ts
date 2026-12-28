import { listHistory } from '@/data/records/history';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { changeRecord, getRecord, saveRecord } from '@/data/records/recordRepository';
import type { EntryType } from '@/data/types';
import { createTestData, type TestData } from '@/test/createTestData';
import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  renameFavorite,
  selectFavorite,
} from './favoriteRepository';

describe('favoriteRepository', () => {
  let data: TestData;
  const add = (name: string, type: EntryType = 'expense', id = name) =>
    addFavorite(data, { id, type, name });
  const namesOf = async (type: EntryType = 'expense') =>
    (await listFavorites(data))[type].map(({ name }) => name);

  beforeEach(async () => {
    data = await createTestData();
  });

  it('R-3.3: keeps one list for each record type', async () => {
    await add('Kopi');
    await add('Gaji', 'income');
    await add('Tarik tunai', 'transfer');
    expect(await listFavorites(data)).toEqual({
      expense: [{ id: 'Kopi', type: 'expense', name: 'Kopi' }],
      income: [{ id: 'Gaji', type: 'income', name: 'Gaji' }],
      transfer: [{ id: 'Tarik tunai', type: 'transfer', name: 'Tarik tunai' }],
    });
  });

  it('R-3.3: refuses a name that is in the same list only', async () => {
    await add('Kopi');
    await expect(add(' kopi ')).rejects.toHaveProperty('problems', { name: 'taken' });
    await add(' Kopi ', 'income', 'other');
    expect(await namesOf()).toEqual(['Kopi']);
    expect(await namesOf('income')).toEqual(['Kopi']);
  });

  it('CAT-11: accepts a name of 50 characters and refuses 51 characters and no name', async () => {
    await add('Belanja bulanan keluarga di Pasar Minggu dan Depok');
    await expect(add('Belanja bulanan keluarga di Pasar Minggu dan Blok M')).rejects.toHaveProperty(
      'problems.name',
      'too_long',
    );
    await expect(add('  ')).rejects.toHaveProperty('problems.name', 'empty');
    expect(await namesOf()).toHaveLength(1);
  });

  it('R-3.3: puts a selected and a new favorite first, also at the same time', async () => {
    for (const name of ['Parkir', 'Kopi', 'Bensin']) await add(name);
    expect(await namesOf()).toEqual(['Bensin', 'Kopi', 'Parkir']);
    await selectFavorite(data, 'Parkir');
    expect(await namesOf()).toEqual(['Parkir', 'Bensin', 'Kopi']);
    data.setNow('2026-12-20T09:00:00+07:00');
    await add('Pulsa');
    expect(await namesOf()).toEqual(['Pulsa', 'Parkir', 'Bensin', 'Kopi']);
  });

  it('keeps the order after a change of a name', async () => {
    for (const name of ['Parkir', 'kopi', 'Bensin']) await add(name);
    await renameFavorite(data, { id: 'Parkir', name: 'Parkir motor' });
    await renameFavorite(data, { id: 'kopi', name: ' Kopi ' });
    expect(await namesOf()).toEqual(['Bensin', 'Kopi', 'Parkir motor']);
    await expect(renameFavorite(data, { id: 'Parkir', name: 'BENSIN' })).rejects.toHaveProperty(
      'problems.name',
      'taken',
    );
  });

  it('R-3.2: a change and a deletion keep the names of old records', async () => {
    const fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 100_000);
    await add('Kopi');
    await saveRecord(data, fixtures.expense());
    await renameFavorite(data, { id: 'Kopi', name: 'Kopi pagi' });
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi' });
    await deleteFavorite(data, 'Kopi');
    await deleteFavorite(data, 'Kopi');
    expect(await namesOf()).toEqual([]);
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi' });
    expect(await listHistory(data, 'favorite', 'Kopi')).toMatchObject([
      { valueBefore: null },
      { valueBefore: { name: 'Kopi' }, valueAfter: { name: 'Kopi pagi' } },
      { valueAfter: null },
    ]);
  });

  it('R-3.1: a new name of a record does not change the favorite', async () => {
    const fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 100_000);
    await add('Kopi');
    await saveRecord(data, fixtures.expense());
    await changeRecord(data, fixtures.expense({ name: 'Kopi susu' }));
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi susu' });
    expect(await namesOf()).toEqual(['Kopi']);
  });

  it('CAT-8: two saves with one id make one favorite, and an unknown favorite is refused', async () => {
    await Promise.all([add('Kopi'), add('Kopi')]);
    expect(await namesOf()).toEqual(['Kopi']);
    await expect(selectFavorite(data, 'none')).rejects.toThrow('favorite_not_found');
    await expect(renameFavorite(data, { id: 'none', name: 'Teh' })).rejects.toThrow(
      'favorite_not_found',
    );
  });
});
