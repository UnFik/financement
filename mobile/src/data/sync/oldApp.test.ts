import { saveLimit } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { rupiah } from '@/domain/money';
import { getSyncStatus } from './status';
import { getUnsentCount, syncNow } from './syncNow';
import { takeOldApp } from '@/test/sync/oldApp';
import {
  createPhone,
  mustSync,
  readData,
  startSync,
  startTeam,
  type Phone,
} from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const OLD_APP = 'cf66f5596ab18ae6254031b92d23fde5f9f7dbe5';

const team = startTeam();
const old = takeOldApp(OLD_APP);
const oldPhones = old.load<typeof import('@/test/sync/phones')>('test/sync/phones');
const oldAccount = old.load<typeof import('@/data/server/accountRepository')>(
  'data/server/accountRepository',
);
const oldRecords = old.load<typeof import('@/data/sync/openRecords')>('data/sync/openRecords');
const oldStatus = old.load<typeof import('./status')>('data/sync/status');

afterAll(() => old.remove());

async function pair() {
  const first = await createPhone('HP A');
  const wallet = await first.addWallet('Tunai', 500_000);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);
  const second = await oldPhones.createPhone('HP B');
  await oldAccount.signIn(second.context, credentials);
  await oldRecords.openWithCode(second.context, { text: code, phoneName: second.name });
  await oldPhones.mustSync(second);
  await mustSync(first);
  return { first, second, wallet };
}

const statusOf = async ({ context }: Pick<Phone, 'context'>) => {
  const { state, unsentCount, problems, questions } = await oldStatus.getSyncStatus(context);
  return { state, unsentCount, problems, questions };
};

const allSynced = { state: 'active', unsentCount: 0, problems: [], questions: [] };

const budgetItems = ({ context }: Phone) =>
  context.database.all(
    `SELECT type FROM sync_versions
     WHERE type IN ('limit', 'move', 'start_day', 'refund', 'warning')`,
  );

async function setLimit({ context, fixtures }: Phone) {
  const { current } = await getPeriodBudgets(context);
  const categoryId = fixtures.category('food');
  await saveLimit(context, { categoryId, periodStart: current.start, amount: rupiah(900_000) });
}

describe('an app without budgets stops the sync safely', () => {
  it('SINK-8, CAT-9: gets a record when only one phone has the new app', async () => {
    const { first, second, wallet } = await pair();
    await first.spend(wallet, 'Kopi', 18_000);
    await mustSync(first);
    await oldPhones.mustSync(second);
    expect(await second.names()).toEqual(['Kopi']);
    expect(await statusOf(second)).toEqual(allSynced);
    expect(await budgetItems(first)).toEqual([]);
  });

  it('SINK-8, CAT-9: stops at the first limit, and the update completes the sync', async () => {
    const { first, second, wallet } = await pair();
    await second.spend(wallet, 'Roti', 5_000);
    await second.spend(wallet, 'Teh', 4_000);
    await setLimit(first);
    await mustSync(first);
    const before = await oldPhones.readData(second);

    expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
    expect(await statusOf(second)).toMatchObject({ state: 'update_needed', unsentCount: 2 });
    expect(await oldPhones.readData(second)).toEqual(before);

    await first.spend(wallet, 'Bensin', 40_000);
    await mustSync(first);
    await second.spend(wallet, 'Parkir', 5_000);
    expect(await second.names()).toEqual(['Parkir', 'Roti', 'Teh']);
    expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
    expect(await second.unsent()).toBe(3);

    await second.context.database.run('CREATE TABLE bills (id TEXT, made_category INTEGER)');
    await second.context.database.run('CREATE TABLE routines (id TEXT)');
    await second.context.database.run(
      'CREATE TABLE bill_dues (id TEXT, bill_id TEXT, due_key TEXT, is_skipped INTEGER)',
    );
    await second.context.database.run(
      'CREATE TABLE routine_periods (id TEXT, routine_id TEXT, period_key TEXT, is_skipped INTEGER)',
    );
    await second.context.database.run(
      'ALTER TABLE categories ADD COLUMN auto_archived INTEGER NOT NULL DEFAULT 0',
    );
    await second.context.database.run(
      `CREATE TABLE bill_payments (id TEXT, bill_id TEXT, due_key TEXT, record_id TEXT,
        total INTEGER, is_counted INTEGER, due_date TEXT)`,
    );
    expect(await syncNow(second.context)).toEqual({ code: 'done' });
    await mustSync(first);
    expect(await getUnsentCount(second.context)).toBe(0);
    expect(await getSyncStatus(second.context)).toMatchObject({ state: 'active', problems: [] });
    for (const phone of [first, second]) {
      const names = await phone.context.database.all<{ name: string }>(
        'SELECT name FROM records ORDER BY name',
      );
      expect(names.map(({ name }) => name)).toEqual(['Bensin', 'Parkir', 'Roti', 'Teh']);
      const { budgets } = await getPeriodBudgets(phone.context);
      expect(budgets.map(({ use }) => use.limit)).toEqual([rupiah(900_000)]);
    }
    expect((await readData(second)).balances).toEqual((await readData(first)).balances);
  });
});
