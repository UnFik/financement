import { addCategory, archiveCategory, changeCategory } from '@/data/categories/categoryRepository';
import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  renameFavorite,
  selectFavorite,
} from '@/data/favorites/favoriteRepository';
import { changeWallet, archiveWallet, listArchivedWallets } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import {
  balanceOf,
  choose,
  expectNoQuestion,
  hasName,
  isDeletion,
  phonesWithRecord,
  questionOf,
} from '@/test/sync/questions';
import { listQuestionItems, type QuestionVersion } from './questions';
import { testNames } from './testNames';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const setOpening = ({ context }: Phone, id: string, whole: number) =>
  changeWallet(context, {
    id,
    name: 'Dompet kecil',
    type: 'cash',
    shownOpeningBalance: rupiah(whole),
    openingDate: parseLocalDate('2026-12-01'),
  });
const hasOpening = (whole: number) => (version: QuestionVersion) =>
  version.values?.opening_balance === rupiah(whole).amount;

const favoritesOf = async ({ context }: Phone) =>
  (await listFavorites(context)).expense.map(({ name }) => name);

describe('two versions of a wallet', () => {
  async function phonesWithWallet(count = 2) {
    const phones = await phonesWithRecord(team, 'Kopi', 20_000, count);
    const { first } = phones;
    const id = await first.addWallet('Dompet kecil', 100_000, {
      openingDate: parseLocalDate('2026-12-01'),
    });
    await mustSync(...phones.phones);
    return { ...phones, id };
  }

  it.each([150_000, 120_000])(
    'SINK-5: a new expense stays after the selection of %i',
    async (selected) => {
      const { first, second, id } = await phonesWithWallet();
      await setOpening(first, id, 150_000);
      await setOpening(second, id, 120_000);
      await mustSync(second, first, second);
      for (const phone of [first, second]) {
        expect(await balanceOf(phone, id)).toBe(120_000);
        expect(await listQuestionItems(phone.context)).toEqual([{ type: 'wallet', id }]);
      }
      expect((await questionOf(first, id)).differences).toEqual(['opening_balance']);
      await second.spend(id, 'Roti', 20_000);
      await choose(first, id, hasOpening(selected));
      await mustSync(first, second, first);

      await expectNoQuestion(first, second);
      await expectEqual(first, second);
      expect(await balanceOf(first, id)).toBe(selected - 20_000);
      expect(await first.names()).toContain('Roti');
    },
  );

  it('SINK-5: shows three versions, and each can be selected', async () => {
    const { first, second, third, phones, id } = await phonesWithWallet(3);
    await setOpening(first, id, 150_000);
    await setOpening(second, id, 120_000);
    await setOpening(third, id, 130_000);
    await mustSync(first, second, third, first, second);
    for (const phone of phones) expect((await questionOf(phone, id)).versions).toHaveLength(3);
    await choose(second, id, hasOpening(130_000));
    await mustSync(second, first, third);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await balanceOf(first, id)).toBe(130_000);
  });

  it('SINK-5: a selected version in the archive with a balance becomes active again', async () => {
    const { first, second, id } = await phonesWithWallet();
    await setOpening(first, id, 0);
    await mustSync(first, second);
    await archiveWallet(first.context, id);
    await setOpening(second, id, 120_000);
    await second.spend(id, 'Roti', 20_000);
    await mustSync(second, first, second);
    await choose(first, id, ({ values }) => typeof values?.archived_at === 'number');
    await mustSync(first, second, first);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await listArchivedWallets(first.context)).toEqual([]);
    expect(await balanceOf(first, id)).toBe(-20_000);
  });
});

describe('two versions of a category', () => {
  const category = { type: 'expense', name: 'Kopi kantor', icon: 'coffee' } as const;

  async function phonesWithCategory() {
    const phones = await phonesWithRecord(team, 'Kopi', 20_000);
    const { first, second, wallet } = phones;
    const id = first.context.newId();
    await addCategory(first.context, { id, ...category }, testNames);
    await first.spend(wallet, 'Roti', 5_000, { categoryId: id });
    await mustSync(first, second);
    return { ...phones, id };
  }
  const rename = ({ context }: Phone, id: string, name: string) =>
    changeCategory(context, { id, name, icon: category.icon }, testNames);

  it.each(['Kopi kerja', 'Ngopi'])('SINK-5: the name "%s" can be selected', async (name) => {
    const { first, second, id } = await phonesWithCategory();
    await rename(first, id, 'Kopi kerja');
    await rename(second, id, 'Ngopi');
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      expect(await phone.names(`categories WHERE id = '${id}'`)).toEqual(['Ngopi']);
    }
    await choose(second, id, hasName(name));
    await mustSync(second, first);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await first.names(`categories WHERE id = '${id}'`)).toEqual([name]);
    expect(await first.names(`records WHERE category_id = '${id}'`)).toEqual(['Roti']);
  });

  it('SINK-5: does not mix a new name with a move to the archive', async () => {
    const { first, second, id } = await phonesWithCategory();
    await rename(first, id, 'Kopi kerja');
    await archiveCategory(second.context, id);
    await mustSync(first, second, first);
    const { versions, differences } = await questionOf(second, id);
    expect(versions.map(({ values }) => [values?.name, values?.archived_at !== null])).toEqual([
      ['Kopi kerja', false],
      ['Kopi kantor', true],
    ]);
    expect(differences).toEqual(['archived_at', 'name']);
  });
});

describe('two versions of a favorite', () => {
  async function phonesWithFavorite(...names: readonly string[]) {
    const phones = await phonesWithRecord(team, 'Kopi', 20_000);
    const { first, second } = phones;
    const ids: string[] = [];
    for (const name of names) {
      const id = first.context.newId();
      ids.push(id);
      await addFavorite(first.context, { id, type: 'expense', name });
    }
    await mustSync(first, second);
    return { ...phones, id: ids[0] ?? '', ids };
  }

  it('SINK-5: asks for the name and changes no old record', async () => {
    const { first, second, id } = await phonesWithFavorite('Kopi');
    await renameFavorite(first.context, { id, name: 'Kopi susu' });
    await renameFavorite(second.context, { id, name: 'Kopi hitam' });
    await mustSync(second, first, second);
    for (const phone of [first, second]) expect(await favoritesOf(phone)).toEqual(['Kopi hitam']);
    await choose(first, id, hasName('Kopi susu'));
    await mustSync(first, second);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await favoritesOf(second)).toEqual(['Kopi susu']);
    expect(await second.names()).toEqual(['Gula', 'Kopi']);
  });

  it('SINK-5: a use is no change, and the order becomes equal', async () => {
    const { first, second, ids } = await phonesWithFavorite('Kopi', 'Teh');
    const [coffee = '', tea = ''] = ids;
    first.context.setNow('2026-12-21T10:00:00+07:00');
    await selectFavorite(first.context, coffee);
    second.context.setNow('2026-12-21T11:00:00+07:00');
    await selectFavorite(second.context, tea);
    await selectFavorite(second.context, coffee);
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    expect(await favoritesOf(first)).toEqual(['Kopi', 'Teh']);
    expect(await favoritesOf(second)).toEqual(['Kopi', 'Teh']);
    expect((await readData(first)).favorites).toEqual((await readData(second)).favorites);
  });

  it.each([
    ['HP A', 'delete'],
    ['HP B', 'delete'],
    ['HP A', 'keep'],
    ['HP B', 'keep'],
  ])('SINK-6: asks for a deleted and changed favorite, %s first, %s', async (order, answer) => {
    const { first, second, id } = await phonesWithFavorite('Kopi');
    await renameFavorite(first.context, { id, name: 'Kopi susu' });
    await deleteFavorite(second.context, id);
    const phones = order === 'HP A' ? [first, second] : [second, first];
    await mustSync(...phones, ...phones);
    for (const phone of [first, second]) {
      expect(await favoritesOf(phone)).toEqual(['Kopi susu']);
      expect((await questionOf(phone, id)).hasDeletion).toBe(true);
    }
    await choose(second, id, answer === 'keep' ? hasName('Kopi susu') : isDeletion);
    await mustSync(second, first, second);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await favoritesOf(first)).toEqual(answer === 'keep' ? ['Kopi susu'] : []);
    expect(await first.names()).toEqual(['Gula', 'Kopi']);
  });

  it.each(['HP A', 'HP B'])(
    'SINK-6: a deleted favorite that was only used goes away, %s first',
    async (order) => {
      const { first, second, id, wallet } = await phonesWithFavorite('Kopi');
      await selectFavorite(first.context, id);
      await first.spend(wallet, 'Kopi', 9_000);
      await deleteFavorite(second.context, id);
      const phones = order === 'HP A' ? [first, second] : [second, first];
      await mustSync(...phones, ...phones);
      await expectNoQuestion(first, second);
      await expectEqual(first, second);
      expect(await favoritesOf(first)).toEqual([]);
      expect(await second.names()).toEqual(['Gula', 'Kopi', 'Kopi']);
    },
  );
});
