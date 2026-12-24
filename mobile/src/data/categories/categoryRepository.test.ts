import { listHistory } from '@/data/records/history';
import type { CategoryType } from '@/data/types';
import { createTestData, type TestData } from '@/test/createTestData';
import { categoryNameOf, type BuiltInNames } from './builtInCategories';
import {
  activateCategory,
  addBuiltInCategories,
  archiveCategory,
  listCategories,
} from './categoryRepository';

const indonesian: BuiltInNames = {
  food: 'Makan & Minum',
  shopping: 'Belanja Harian',
  transport: 'Transportasi',
  entertainment: 'Hiburan',
  house: 'Rumah',
  health: 'Kesehatan',
  education: 'Pendidikan',
  fee: 'Biaya admin',
  salary: 'Gaji',
  bonus: 'Bonus',
  gift: 'Hadiah',
  other: 'Lainnya',
};
const english: BuiltInNames = { ...indonesian, entertainment: 'Entertainment' };
const expenseNames = [
  'Makan & Minum',
  'Belanja Harian',
  'Transportasi',
  'Hiburan',
  'Rumah',
  'Kesehatan',
  'Pendidikan',
  'Biaya admin',
  'Lainnya',
];

describe('categoryRepository', () => {
  let data: TestData;
  const namesOf = async (list: CategoryType | 'archived', names = indonesian) =>
    (await listCategories(data))[list].map((category) => categoryNameOf(category, names));
  const idOf = async (type: CategoryType, name: string) => {
    const lists = await listCategories(data);
    const found = [...lists[type], ...lists.archived].find(
      (category) => category.type === type && categoryNameOf(category, indonesian) === name,
    );
    if (!found) throw new Error('The category is not there.');
    return found.id;
  };

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
  });

  it('CAT-13: has the 13 built-in categories in the order of the list', async () => {
    expect(await namesOf('expense')).toEqual(expenseNames);
    expect(await namesOf('income')).toEqual(['Gaji', 'Bonus', 'Hadiah', 'Lainnya']);
    expect(await namesOf('archived')).toEqual([]);
    const { expense, income } = await listCategories(data);
    expect(expense.map(({ icon }) => icon).join(' ')).toBe(
      'food shopping transport music house health education fee other',
    );
    expect(income.map(({ icon }) => icon)).toEqual(['salary', 'star', 'gift', 'other']);
  });

  it('adds nothing at the second start, also for an archived category', async () => {
    await archiveCategory(data, await idOf('expense', 'Hiburan'));
    await Promise.all([addBuiltInCategories(data), addBuiltInCategories(data)]);
    expect(await namesOf('expense')).toEqual(expenseNames.filter((name) => name !== 'Hiburan'));
    expect(await namesOf('income')).toHaveLength(4);
    expect(await namesOf('archived')).toEqual(['Hiburan']);
  });

  it('CAT-7: archives and activates a category, and keeps its place and its history', async () => {
    const id = await idOf('expense', 'Biaya admin');
    await archiveCategory(data, id);
    await archiveCategory(data, id);
    expect(await namesOf('expense')).not.toContain('Biaya admin');
    await activateCategory(data, id);
    await activateCategory(data, id);
    expect(await namesOf('expense')).toEqual(expenseNames);
    const history = await listHistory(data, 'category', id);
    expect(history).toHaveLength(3);
    expect(history[1]).toMatchObject({
      valueBefore: { archived_at: null },
      valueAfter: { archived_at: data.now() },
    });
  });

  it('decision 70: keeps one active category in each list', async () => {
    for (const name of ['Hadiah', 'Lainnya', 'Bonus']) {
      await archiveCategory(data, await idOf('income', name));
    }
    await expect(archiveCategory(data, await idOf('income', 'Gaji'))).rejects.toMatchObject({
      code: 'last_active_category',
    });
    expect(await namesOf('income')).toEqual(['Gaji']);
    await archiveCategory(data, await idOf('expense', 'Hiburan'));
    expect(await namesOf('expense')).toHaveLength(8);
  });

  it('refuses a category that is not there', async () => {
    const error = { code: 'category_not_found' };
    await expect(archiveCategory(data, 'none')).rejects.toMatchObject(error);
    await expect(activateCategory(data, 'none')).rejects.toMatchObject(error);
  });

  it('UMUM-6: a second language changes only the names of the built-in categories', async () => {
    await data.database.run(
      "UPDATE categories SET name = 'Rumah kontrakan' WHERE built_in_key = 'house'",
    );
    const names = await namesOf('expense', english);
    expect(names).toContain('Entertainment');
    expect(names).toContain('Rumah kontrakan');
    expect(categoryNameOf({ builtInKey: null, name: 'Hiburan' }, english)).toBe('Hiburan');
  });
});
