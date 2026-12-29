import { changeRecord } from '@/data/records/recordRepository';
import { rupiah } from '@/domain/money';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam } from '@/test/sync/phones';
import {
  amountOf,
  amountsInHistory,
  amountsOf,
  balanceOf,
  choose,
  expectNoQuestion,
  hasAmount,
  hasName,
  phonesWithRecord,
  questionOf,
} from '@/test/sync/questions';
import { chooseVersion, listQuestionItems } from './questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const twoAmounts = async () => {
  const phones = await phonesWithRecord(team, 'Kopi', 20_000);
  await phones.first.change(phones.id, 25_000);
  await phones.second.change(phones.id, 30_000);
  return phones;
};

describe('two versions of a record', () => {
  it.each([
    ['HP B', 30_000, 0],
    ['HP A', 25_000, 0],
    ['HP B with a clock one day behind', 30_000, 1],
  ])('SINK-5: all phones use the version of the first phone, %s', async (order, used, days) => {
    const phones = await phonesWithRecord(team, 'Kopi', 20_000);
    const { first, second, wallet, id } = phones;
    if (days > 0) first.context.setNow('2026-12-22T09:00:00+07:00');
    await first.change(id, 25_000);
    await second.change(id, 30_000);
    const [early, late] = order.startsWith('HP B') ? [second, first] : [first, second];
    await mustSync(early, late, early);

    for (const phone of [first, second]) {
      expect(await amountOf(phone, id)).toBe(used);
      expect(await balanceOf(phone, wallet)).toBe(99_000 - used);
      expect(await listQuestionItems(phone.context)).toEqual([{ type: 'record', id }]);
    }
    await expectEqual(first, second);
    const { versions, differences, hasDeletion, shownId } = await questionOf(first, id);
    expect(versions).toHaveLength(2);
    expect(versions.find(({ isThisPhone }) => isThisPhone)?.values?.amount).toBe(
      rupiah(25_000).amount,
    );
    const other = versions.find(({ isThisPhone }) => !isThisPhone);
    expect(other).toMatchObject({ phoneName: 'HP B', values: { amount: rupiah(30_000).amount } });
    expect(versions.find(({ id: version }) => version === shownId)?.values?.amount).toBe(
      rupiah(used).amount,
    );
    expect({ differences, hasDeletion }).toEqual({ differences: ['amount'], hasDeletion: false });
  });

  it('SINK-5, UMUM-5: a selection closes the question and the history has both versions', async () => {
    const { first, second, wallet, id } = await twoAmounts();
    await mustSync(second, first, second);
    team.network.goOffline();
    expect(await choose(first, id, hasAmount(25_000))).toBe('saved');
    expect(await amountOf(first, id)).toBe(25_000);
    expect(await first.unsent()).toBe(1);
    await expectNoQuestion(first);
    team.network.goOnline();
    await mustSync(first, second);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    for (const phone of [first, second]) {
      expect(await amountOf(phone, id)).toBe(25_000);
      expect(await balanceOf(phone, wallet)).toBe(74_000);
      const amounts = await amountsInHistory(phone, id);
      for (const amount of [20_000, 25_000, 30_000]) expect(amounts).toContain(amount);
    }
  });

  it('SINK-5: two different selections make the question again', async () => {
    const { first, second, id } = await twoAmounts();
    await mustSync(second, first, second);
    await choose(first, id, hasAmount(25_000));
    await choose(second, id, hasAmount(30_000));
    await mustSync(first, second, first);

    for (const phone of [first, second]) {
      expect(await amountsOf(phone, id)).toEqual([25_000, 30_000]);
      expect(await amountOf(phone, id)).toBe(25_000);
    }
    await choose(second, id, hasAmount(30_000));
    await mustSync(second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
  });

  it('SINK-5: does not mix two different fields', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    await first.change(id, 25_000);
    await second.change(id, 20_000, { name: 'Kopi susu' });
    await mustSync(first, second, first);

    const { versions, differences } = await questionOf(first, id);
    expect(versions.map(({ values }) => [values?.name, values?.amount])).toEqual([
      ['Kopi', rupiah(25_000).amount],
      ['Kopi susu', rupiah(20_000).amount],
    ]);
    expect(differences).toEqual(['amount', 'name']);
    await choose(second, id, hasName('Kopi susu'));
    await mustSync(second, first);
    expect(await amountOf(first, id)).toBe(20_000);
    await expectEqual(first, second);
  });

  it('SINK-5: does not ask after equal changes', async () => {
    const { first, second, id } = await phonesWithRecord(team, 'Kopi', 20_000);
    await first.change(id, 25_000);
    second.context.setNow('2026-12-21T10:00:00+07:00');
    await second.change(id, 25_000);
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    expect(await amountOf(second, id)).toBe(25_000);
    expect(await amountOf(first, id)).toBe(25_000);
  });

  it('SINK-5: shows three versions on three phones, and each can be selected', async () => {
    const { first, second, third, phones, id } = await phonesWithRecord(team, 'Kopi', 20_000, 3);
    await first.change(id, 25_000);
    await second.change(id, 30_000);
    await third.change(id, 35_000);
    await mustSync(second, first, third, first, second);
    for (const phone of phones) {
      expect(await amountOf(phone, id)).toBe(30_000);
      expect(await amountsOf(phone, id)).toEqual([30_000, 25_000, 35_000]);
    }
    await choose(first, id, hasAmount(35_000));
    await mustSync(first, second, third);

    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    for (const phone of phones) {
      expect(await amountOf(phone, id)).toBe(35_000);
      const amounts = await amountsInHistory(phone, id);
      for (const amount of [25_000, 30_000, 35_000]) expect(amounts).toContain(amount);
    }
  });

  it.each([
    ['HP A', 60_000, 2_500, hasAmount(60_000)],
    ['HP B', 50_000, 5_000, hasAmount(50_000)],
  ])('SINK-5: keeps a transfer and its fee of %s together', async (_, amount, fee, isWanted) => {
    const { first, second, wallet } = await phonesWithRecord(team, 'Kopi', 20_000);
    const bank = await first.addWallet('Bank Melati', 200_000);
    const id = await first.move(bank, wallet, 50_000, 2_500);
    await mustSync(first, second);
    const values = { id, walletId: bank, destinationWalletId: wallet };
    const changeOf = (whole: number, cost: number) =>
      first.fixtures.transfer({ ...values, amount: rupiah(whole), fee: rupiah(cost) });
    await changeRecord(first.context, changeOf(60_000, 2_500));
    await changeRecord(second.context, changeOf(50_000, 5_000));
    await mustSync(second, first, second);
    await choose(second, id, isWanted);
    await mustSync(second, first);

    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    for (const phone of [first, second]) {
      expect(await balanceOf(phone, bank)).toBe(200_000 - amount - fee);
      expect(await balanceOf(phone, wallet)).toBe(79_000 + amount);
    }
  });

  it('SINK-5: refuses a selection from an old page and changes nothing', async () => {
    const { first, second, id } = await twoAmounts();
    await mustSync(second, first);
    const { item, versions } = await questionOf(first, id);
    const seen = versions.map((version) => version.id);
    await first.change(id, 40_000);
    const selection = { item, versionId: seen[0] ?? '', seen };
    expect(await chooseVersion(first.context, selection)).toBe('changed');
    expect(await amountOf(first, id)).toBe(40_000);
    expect((await amountsOf(first, id)).sort()).toEqual([25_000, 40_000]);

    await mustSync(first, second);
    await expectEqual(first, second);
    await choose(first, id, hasAmount(40_000));
    await mustSync(first, second);
    await expectNoQuestion(first, second);
    expect(await amountOf(second, id)).toBe(40_000);
  });
});
