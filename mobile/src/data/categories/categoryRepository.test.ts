import { listHistory } from '@/data/records/history';
import type { CategoryType } from '@/data/types';
import { createTestData, type TestData } from '@/test/createTestData';
import { categoryNameOf, type BuiltInNames } from './builtInCategories';
import {
  activateCategory,
  addBuiltInCategories,
  addCategory,
  archiveCategory,
  changeCategory,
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

  it('CAT-7: gives each built-in category the same id on each phone', async () => {
    const otherPhone = await createTestData('2027-03-01T10:00:00+09:00');
    otherPhone.newId();
    await addBuiltInCategories(otherPhone);
    const idsOf = async (phone: TestData) => {
      const { expense, income } = await listCategories(phone);
      return [...expense, ...income].map(({ id }) => id);
    };
    const ids = await idsOf(data);
    expect(await idsOf(otherPhone)).toEqual(ids);
    expect(new Set(ids).size).toBe(13);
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
    const archivedAt = data.now();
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
      valueAfter: { archived_at: archivedAt },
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

  describe('add and change', () => {
    const category = (values = {}) => ({
      id: 'sport',
      type: 'expense' as const,
      name: ' Olahraga ',
      icon: 'sport',
      ...values,
    });
    const nameError = (name: string) => ({ code: 'input_invalid', problems: { name } });

    it('CAT-13: adds a category to one list, one time for one id', async () => {
      await Promise.all([
        addCategory(data, category(), indonesian),
        addCategory(data, category(), indonesian),
      ]);
      expect(await namesOf('expense')).toEqual([...expenseNames, 'Olahraga']);
      expect(await namesOf('income')).not.toContain('Olahraga');
      expect((await listCategories(data)).expense.at(-1)?.icon).toBe('sport');
      expect(await listHistory(data, 'category', 'sport')).toHaveLength(1);
    });

    it('CAT-2: refuses an empty name and a name of 51 characters', async () => {
      const longest = 'Belanja bulanan keluarga di Pasar Minggu dan Depok';
      const tooLong = 'Belanja bulanan keluarga di Pasar Minggu dan Blok M';
      const add = (name: string) => addCategory(data, category({ name }), indonesian);
      await expect(add('  ')).rejects.toMatchObject(nameError('empty'));
      await expect(add(tooLong)).rejects.toMatchObject(nameError('too_long'));
      await add(longest);
      expect(await namesOf('expense')).toContain(longest);
    });

    it('decision 70: refuses an equal name in the same list, also from the archive', async () => {
      const add = (type: CategoryType) =>
        addCategory(data, category({ id: type, type, name: ' hiburan ' }), indonesian);
      await expect(add('expense')).rejects.toMatchObject(nameError('taken'));
      await archiveCategory(data, await idOf('expense', 'Hiburan'));
      await expect(add('expense')).rejects.toMatchObject(nameError('taken'));
      await add('income');
      expect(await namesOf('income')).toContain('hiburan');
      const change = { id: await idOf('expense', 'Rumah'), name: 'HIBURAN', icon: 'house' };
      await expect(changeCategory(data, change, indonesian)).rejects.toMatchObject(
        nameError('taken'),
      );
    });

    it('decision 70: changes only the capital letters of a name', async () => {
      await addCategory(data, category({ name: 'olahraga' }), indonesian);
      await changeCategory(data, category({ name: 'Olahraga' }), indonesian);
      expect(await namesOf('expense')).toContain('Olahraga');
    });

    it('CAT-13: keeps the changed name of a built-in category after a new start', async () => {
      const id = await idOf('expense', 'Hiburan');
      await changeCategory(data, { id, name: 'Hobi', icon: 'star' }, indonesian);
      await addBuiltInCategories(data);
      expect(await namesOf('expense', english)).toContain('Hobi');
      expect(await namesOf('expense')).toHaveLength(9);
      const [, changed] = await listHistory(data, 'category', id);
      expect(changed).toMatchObject({
        valueBefore: { name: null },
        valueAfter: { name: 'Hobi', icon: 'star' },
      });
    });

    it('UMUM-6: a change of only the icon keeps the name of the language', async () => {
      const id = await idOf('expense', 'Hiburan');
      await changeCategory(data, { id, name: 'Hiburan', icon: 'gift' }, indonesian);
      expect(await namesOf('expense', english)).toContain('Entertainment');
    });

    it('CAT-2: keeps the old name when the new name is empty', async () => {
      const id = await idOf('expense', 'Hiburan');
      const change = { id, name: '', icon: 'music' };
      await expect(changeCategory(data, change, indonesian)).rejects.toMatchObject(
        nameError('empty'),
      );
      expect(await namesOf('expense')).toEqual(expenseNames);
    });
  });
});
