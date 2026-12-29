import { addFavorite, deleteFavorite, listFavorites } from '@/data/favorites/favoriteRepository';
import {
  deleteRecord,
  listDeletedRecords,
  removeExpiredRecords,
  restoreRecord,
} from '@/data/records/trash';
import { addDays, parseLocalDate } from '@/domain/localDate';
import { expectEqual, pairWithWallet, recordsWithout, walletOf } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import { readVersions } from './versionRows';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const FIRST_DAY = parseLocalDate('2026-12-21');

async function startDay(day: number, ...phones: readonly Phone[]) {
  for (const { context } of phones) {
    context.setNow(`${addDays(FIRST_DAY, day)}T09:00:00+07:00`);
    await removeExpiredRecords(context);
  }
}

const trashOf = async ({ context }: Phone) =>
  (await listDeletedRecords(context)).map(({ record }) => 'name' in record && record.name);

const balances = async (phone: Phone) => (await readData(phone)).balances;

const isQuestion = async ({ context }: Phone, id: string) =>
  (await readVersions(context.database, { type: 'record', id })).resolution.isQuestion;

async function pairWithRecord(name: string) {
  const phones = await pairWithWallet(team);
  const { first, second } = phones;
  const wallet = await walletOf(first);
  const id = await first.spend(wallet, name, 20_000);
  await mustSync(first, second);
  return { ...phones, wallet, id };
}

const traces = async ({ context }: Phone, id: string) => ({
  rows: await context.database.all('SELECT id FROM records WHERE id = ?', [id]),
  history: await context.database.all('SELECT id FROM change_log WHERE entity_id = ?', [id]),
  contents: await context.database.all(
    `SELECT kind FROM sync_versions WHERE item_id = ? AND content IS NOT NULL AND kind <> 'removed'`,
    [id],
  ),
  boxes: await context.database.all(
    `SELECT number FROM sync_sent WHERE item_id = ? AND state = 'confirmed' AND box <> ''
     AND removes = '[]'`,
    [id],
  ),
});
const nothing = { rows: [], history: [], contents: [], boxes: [] };

describe('30 days after a deletion', () => {
  it.each([30, 40])(
    'CAT-6: day %i removes the record from two phones and the server',
    async (day) => {
      const { first, second, credentials, code, id } = await pairWithRecord('Kopi');
      await deleteRecord(first.context, id);
      await mustSync(first, second);
      expect(await trashOf(second)).toEqual(['Kopi']);
      const before = await balances(first);

      await startDay(29, first, second);
      expect(await trashOf(first)).toEqual(['Kopi']);
      await startDay(day, first, second);
      for (const phone of [first, second]) {
        expect(await trashOf(phone)).toEqual([]);
        expect(await traces(phone, id)).toEqual(nothing);
        await expect(restoreRecord(phone.context, id)).rejects.toMatchObject({
          code: 'record_not_found',
        });
      }
      await mustSync(first, second, first);
      await expectEqual(first, second);
      expect(await first.names('records')).toEqual(['Gula']);
      expect(await balances(second)).toEqual(before);

      const versions = await first.context.database.all<{ change_id: string }>(
        "SELECT change_id FROM sync_versions WHERE item_id = ? AND kind <> 'removed'",
        [id],
      );
      expect(versions).toHaveLength(2);
      const ids = versions.map(({ change_id }) => `x'${change_id.replaceAll('-', '')}'`).join();
      expect(
        await team.server.read(
          `SELECT length(box) AS size FROM changes WHERE change_id IN (${ids})`,
        ),
      ).toEqual([{ size: 0 }, { size: 0 }]);

      const third = await createPhone('HP C');
      third.context.setNow(`${addDays(FIRST_DAY, day)}T09:00:00+07:00`);
      await team.join(third, credentials, code);
      await mustSync(third);
      expect(await third.names('records')).toEqual(['Gula']);
      expect(await third.problems()).toEqual([]);
      expect(await balances(third)).toEqual(before);
    },
  );

  it('CAT-6: removes a transfer together with its fee', async () => {
    const { first, second, wallet } = await pairWithRecord('Kopi');
    const other = await first.addWallet('Bank Melati', 50_000);
    const id = await first.move(wallet, other, 10_000, 2_500);
    await mustSync(first, second);
    await deleteRecord(second.context, id);
    await mustSync(second, first);
    await startDay(30, second);
    await mustSync(second, first);

    await expectEqual(first, second);
    expect(await first.count("records WHERE type = 'transfer' OR transfer_id IS NOT NULL")).toBe(0);
  });

  it('CAT-6, CAT-9: a deletion that was not sent for 30 days removes the record', async () => {
    const { first, second, id } = await pairWithRecord('Kopi');
    team.network.goOffline();
    await deleteRecord(first.context, id);
    await startDay(30, first);
    expect(await first.unsent()).toBe(1);
    team.network.goOnline();
    await startDay(30, second);
    expect(await second.names()).toEqual(['Gula', 'Kopi']);

    await mustSync(first, second);
    await expectEqual(first, second);
    expect(await second.names('records')).toEqual(['Gula']);
  });

  it('CAT-6: sends nothing for a record that no other phone got', async () => {
    const { first, second, wallet } = await pairWithRecord('Kopi');
    const id = await first.spend(wallet, 'Roti', 5_000);
    await deleteRecord(first.context, id);
    await startDay(30, first, second);
    expect(await first.unsent()).toBe(0);
    await mustSync(first, second);
    await expectEqual(first, second);
  });

  it.each(['the removal', 'the restore'])(
    'CAT-6, CAT-9: a restore from day 29 wins on day 31 when %s arrives first',
    async (order) => {
      const { first, second, id, credentials, code } = await pairWithRecord('Kopi');
      const before = await balances(first);
      await first.change(id, 25_000);
      await first.change(id, 20_000);
      await mustSync(first, second);
      await deleteRecord(second.context, id);
      await mustSync(second, first);

      await startDay(29, first);
      await restoreRecord(first.context, id);
      await startDay(30, second);
      expect(await second.names('records')).toEqual(['Gula']);
      await startDay(31, first, second);
      const phones = order === 'the removal' ? [second, first] : [first, second];
      await mustSync(...phones, ...phones, ...phones);

      await expectEqual(first, second);
      expect(await second.names()).toEqual(['Gula', 'Kopi']);
      expect(await balances(second)).toEqual(before);
      expect(await isQuestion(first, id)).toBe(false);
      const third = await createPhone('HP C');
      third.context.setNow(`${addDays(FIRST_DAY, 31)}T09:00:00+07:00`);
      await team.join(third, credentials, code);
      await mustSync(third);
      await expectEqual(first, third);
    },
  );

  it('SINK-6: a record that waits for a decision stays', async () => {
    const { first, second, id } = await pairWithRecord('Bensin');
    await deleteRecord(second.context, id);
    await first.change(id, 50_000);
    await mustSync(second, first, second);
    await startDay(30, first, second);
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await phone.names()).toEqual(['Bensin', 'Gula']);
      expect(await isQuestion(phone, id)).toBe(true);
    }
    await expectEqual(first, second);
  });

  it('SINK-6: a new deletion of a record with a question does not remove the other version', async () => {
    const { first, second, id } = await pairWithRecord('Bensin');
    await second.change(id, 40_000);
    await first.change(id, 50_000);
    await mustSync(second, first);
    await deleteRecord(first.context, id);
    await startDay(30, first);
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await phone.names()).toEqual(['Bensin', 'Gula']);
      expect(await isQuestion(phone, id)).toBe(true);
    }
  });

  it('SINK-6: a change that arrives after the permanent removal makes a question', async () => {
    const { first, second, id } = await pairWithRecord('Bensin');
    await first.change(id, 50_000);
    await deleteRecord(second.context, id);
    await mustSync(second);
    await startDay(30, second);
    await mustSync(second);
    await startDay(30, first);
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await phone.names()).toEqual(['Bensin', 'Gula']);
      expect(await isQuestion(phone, id)).toBe(true);
    }
    expect(await recordsWithout(first, [])).toEqual(await recordsWithout(second, []));
  });
});

it('SINK-6: a deleted favorite goes away from all phones and leaves no old value', async () => {
  const { first, second } = await pairWithRecord('Kopi');
  const id = first.context.newId();
  await addFavorite(first.context, { id, type: 'expense', name: 'Bubur ayam' });
  await mustSync(first, second);
  await deleteFavorite(second.context, id);
  expect(await second.unsent()).toBe(1);
  expect(await traces(second, id)).toEqual(nothing);
  await mustSync(second, first);

  await expectEqual(first, second);
  expect((await listFavorites(first.context)).expense).toEqual([]);
  expect(await traces(first, id)).toEqual(nothing);
});
