import {
  deleteRecord,
  listDeletedRecords,
  removeExpiredRecords,
  restoreRecord,
} from '@/data/records/trash';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import {
  amountOf,
  amountsInHistory,
  amountsOf,
  balanceOf,
  choose,
  expectNoQuestion,
  hasAmount,
  isDeletion,
  phonesWithRecord,
  questionOf,
} from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const trashOf = async ({ context }: Phone) =>
  (await listDeletedRecords(context)).map(({ record }) => record.id);

describe('a deletion against a change', () => {
  it.each([
    ['HP A', 'keep'],
    ['HP B', 'keep'],
    ['HP A', 'delete'],
    ['HP B', 'delete'],
  ])('SINK-6, UMUM-5: %s connects first, and the user selects to %s', async (order, answer) => {
    const { first, second, wallet, id } = await phonesWithRecord(team, 'Bensin', 40_000);
    await first.change(id, 50_000);
    await deleteRecord(second.context, id);
    const phones = order === 'HP A' ? [first, second] : [second, first];
    await mustSync(...phones, ...phones);
    for (const phone of [first, second]) {
      expect((await amountsOf(phone, id)).sort()).toEqual([50_000, 'deleted']);
      expect((await questionOf(phone, id)).hasDeletion).toBe(true);
      expect(await amountOf(phone, id)).toBe(50_000);
      expect(await trashOf(phone)).toEqual([]);
    }
    const isKept = answer === 'keep';
    await choose(first, id, isKept ? hasAmount(50_000) : isDeletion);
    await mustSync(first, second);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    for (const phone of [first, second]) {
      expect(await amountOf(phone, id)).toBe(isKept ? 50_000 : null);
      expect(await trashOf(phone)).toEqual(isKept ? [] : [id]);
      expect(await balanceOf(phone, wallet)).toBe(isKept ? 49_000 : 99_000);
      expect(await amountsInHistory(phone, id)).toContain(50_000);
    }
  });

  it.each([0, 1, 2])('SINK-6: phone %i of three can decide', async (index) => {
    const { first, second, third, phones, wallet, id } = await phonesWithRecord(
      team,
      'Bensin',
      40_000,
      3,
    );
    await deleteRecord(second.context, id);
    await mustSync(second, third);
    expect(await trashOf(third)).toEqual([id]);
    await first.change(id, 50_000);
    await mustSync(first, second, third);
    for (const phone of phones) {
      expect(await amountOf(phone, id)).toBe(50_000);
      expect(await trashOf(phone)).toEqual([]);
      expect(await balanceOf(phone, wallet)).toBe(49_000);
    }
    const decider = phones[index] ?? first;
    await choose(decider, id, isDeletion);
    await mustSync(decider, ...phones);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await trashOf(third)).toEqual([id]);
  });

  it('SINK-6: does not ask after two deletions', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Bensin', 40_000);
    await deleteRecord(first.context, id);
    await deleteRecord(second.context, id);
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    for (const phone of [first, second]) expect(await trashOf(phone)).toEqual([id]);
  });

  it.each([
    ['Rp 50.000', hasAmount(50_000), 50_000],
    ['Rp 60.000', hasAmount(60_000), 60_000],
    ['the deletion', isDeletion, null],
  ])('SINK-6: two changes and one deletion, select %s', async (_, isWanted, amount) => {
    const { first, second, third, phones, id } = await phonesWithRecord(team, 'Bensin', 40_000, 3);
    await first.change(id, 50_000);
    await third.change(id, 60_000);
    await deleteRecord(second.context, id);
    await mustSync(second, third, first, second, third);
    for (const phone of phones) {
      expect(await amountOf(phone, id)).toBe(60_000);
      expect(await amountsOf(phone, id)).toEqual(['deleted', 60_000, 50_000]);
    }
    await choose(second, id, isWanted);
    await mustSync(second, first, third);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await amountOf(third, id)).toBe(amount);
  });

  it('SINK-6: does not ask after a restore of a known deletion', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Bensin', 40_000);
    await deleteRecord(second.context, id);
    await mustSync(second, first);
    await restoreRecord(first.context, id);
    await mustSync(first, second);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await amountOf(second, id)).toBe(40_000);
  });

  it.each([
    ['HP A', 'keep'],
    ['HP B', 'keep'],
    ['HP A', 'delete'],
    ['HP B', 'delete'],
  ])('SINK-6: after a permanent removal %s can select to %s', async (name, answer) => {
    const { first, second, id } = await phonesWithRecord(team, 'Bensin', 40_000);
    await first.change(id, 50_000);
    await deleteRecord(second.context, id);
    await mustSync(second);
    for (const { context } of [first, second]) {
      context.setNow('2027-01-20T09:00:00+07:00');
      await removeExpiredRecords(context);
    }
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      expect((await amountsOf(phone, id)).sort()).toEqual([50_000, 'deleted']);
      expect(await amountOf(phone, id)).toBe(50_000);
    }
    const decider = name === 'HP A' ? first : second;
    await choose(decider, id, answer === 'keep' ? hasAmount(50_000) : isDeletion);
    await mustSync(decider, first, second, first, second);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await amountOf(second, id)).toBe(answer === 'keep' ? 50_000 : null);
    if (answer === 'keep') expect(await amountsInHistory(second, id)).toContain(40_000);
  });
});
