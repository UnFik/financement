import { migrations } from '@/data/migrations';
import { runMigrations } from '@/data/migrations/runMigrations';
import { getSyncStatus } from './status';
import { getUnsentCount, syncNow } from './syncNow';
import { addBill, addRoutine, electricity, readBillData } from '@/test/sync/bills';
import { takeOldApp } from '@/test/sync/oldApp';
import { createPhone, mustSync, startSync, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const OLD_APP = 'd6711af9bd8beccb7b7f4f5dd9ba72f27b72cc52';

const team = startTeam();
const old = takeOldApp(OLD_APP);
const oldPhones = old.load<typeof import('@/test/sync/phones')>('test/sync/phones');
const oldAccount = old.load<typeof import('@/data/server/accountRepository')>(
  'data/server/accountRepository',
);
const oldRecords = old.load<typeof import('@/data/sync/openRecords')>('data/sync/openRecords');
const oldStatus = old.load<typeof import('./status')>('data/sync/status');
const oldDriver = old.load<typeof import('@/test/nodeDriver')>('test/nodeDriver');

const create = oldDriver.createNodeDriver;
const oldDrivers: ReturnType<typeof create>[] = [];
jest.spyOn(oldDriver, 'createNodeDriver').mockImplementation((connection) => {
  const driver = create(connection);
  oldDrivers.push(driver);
  return driver;
});

afterAll(() => old.remove());

async function pair() {
  const first = await createPhone('HP A');
  const wallet = await first.addWallet('Tunai', 500_000);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);
  oldDrivers.length = 0;
  const second = await oldPhones.createPhone('HP B');
  const driver = oldDrivers[0]!;
  await oldAccount.signIn(second.context, credentials);
  await oldRecords.openWithCode(second.context, { text: code, phoneName: second.name });
  await oldPhones.mustSync(second);
  await mustSync(first);
  const update = () => runMigrations(driver, migrations);
  return { first, second, wallet, update };
}

type Pair = Awaited<ReturnType<typeof pair>>;

const statusOf = async ({ second }: Pair) => {
  const { state, unsentCount, problems, questions } = await oldStatus.getSyncStatus(second.context);
  return { state, unsentCount, problems, questions };
};

const allSynced = { state: 'active', unsentCount: 0, problems: [], questions: [] };

const keptData = async ({ second }: Pair) => {
  const { records, wallets, balances } = await oldPhones.readData(second);
  return { records, wallets, balances };
};

const newItems = [
  ['bill', ({ first }: Pair) => addBill(first, electricity)],
  ['schedule', ({ first, wallet }: Pair) => addRoutine(first, wallet)],
] as const;

describe('an app without bills stops the sync safely', () => {
  it('SINK-8: gets an expense when the new app has no bill', async () => {
    const phones = await pair();
    const { first, second, wallet } = phones;
    await first.spend(wallet, 'Kopi', 18_000);
    await mustSync(first);
    await oldPhones.mustSync(second);
    expect(await second.names()).toEqual(['Kopi']);
    expect(await statusOf(phones)).toEqual(allSynced);
  });

  it.each(newItems)(
    'SINK-8, D-15: stops at the first %s, and the update completes the sync',
    async (_, add) => {
      const phones = await pair();
      const { first, second, wallet, update } = phones;
      await second.spend(wallet, 'Roti', 5_000);
      await second.spend(wallet, 'Teh', 4_000);
      await add(phones);
      await mustSync(first);
      const before = await keptData(phones);

      expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
      expect(await statusOf(phones)).toMatchObject({ state: 'update_needed', unsentCount: 2 });
      expect(await keptData(phones)).toEqual(before);

      await second.spend(wallet, 'Parkir', 5_000);
      expect(await second.names()).toEqual(['Parkir', 'Roti', 'Teh']);
      expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
      expect(await second.unsent()).toBe(3);

      await update();
      expect(await getUnsentCount(second.context)).toBe(3);
      expect(await syncNow(second.context)).toEqual({ code: 'done' });
      await mustSync(first);
      expect(await getUnsentCount(second.context)).toBe(0);
      expect(await getSyncStatus(second.context)).toMatchObject({
        state: 'active',
        problems: [],
        questions: [],
      });
      for (const phone of [first, second]) {
        const names = await phone.context.database.all<{ name: string }>(
          'SELECT name FROM records ORDER BY name',
        );
        expect(names.map(({ name }) => name)).toEqual(['Parkir', 'Roti', 'Teh']);
      }
      const data = await readBillData(first);
      expect(await readBillData(second)).toEqual(data);
      expect(await second.context.database.all('SELECT * FROM sync_inbox')).toEqual([]);
    },
  );
});
