import { randomUUID } from 'node:crypto';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveAdjustment } from '@/data/records/adjustment';
import { changeRecord, getRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { addCategory } from '@/data/categories/categoryRepository';
import { addFavorite } from '@/data/favorites/favoriteRepository';
import { makeAccount, signIn } from '@/data/server/accountRepository';
import { checkPassword } from '@/data/sync/listSteps';
import { prepareNewCode, saveNewCode } from '@/data/sync/newCode';
import { openWithCode } from '@/data/sync/openRecords';
import { listPhones } from '@/data/sync/phones';
import { finishStart, prepareStart } from '@/data/sync/start';
import { getUnsentCount, syncNow } from '@/data/sync/syncNow';
import type { SyncContext } from '@/data/sync/syncState';
import { testNames } from '@/data/sync/testNames';
import {
  archiveWallet,
  listArchivedWallets,
  listWallets,
  type WalletInput,
} from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import type { EntryInput } from '@/data/types';
import { createTestData } from '@/test/createTestData';
import { Network } from './network';
import { SyncServer } from './syncServer';

const PASSWORD = 'hujan sore di taman kota';
const ACCOUNTS_IN_ONE_RUN = 9;

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export type Phone = Awaited<ReturnType<typeof createPhone>>;

export async function createPhone(name: string) {
  const data = await createTestData();
  const context: SyncContext & Pick<typeof data, 'setNow' | 'setTimeZone'> = {
    ...data,
    newId: randomUUID,
    builtInNames: testNames,
    isEncrypted: true,
  };
  const { database } = context;
  const fixtures = await createRecordFixtures(context);
  const save = async (input: EntryInput) => {
    await saveRecord(context, input);
    return input.id;
  };
  return {
    name,
    context,
    fixtures,
    addWallet: async (title: string, whole: number, values: Partial<WalletInput> = {}) => {
      const id = randomUUID();
      await fixtures.addWallet(id, whole, { name: title, ...values });
      return id;
    },
    spend: (walletId: string, title: string, whole: number, values: Partial<EntryInput> = {}) =>
      save(
        fixtures.expense({
          id: randomUUID(),
          walletId,
          name: title,
          amount: rupiah(whole),
          ...values,
        }),
      ),
    receive: (walletId: string, title: string, whole: number) =>
      save(fixtures.income({ id: randomUUID(), walletId, name: title, amount: rupiah(whole) })),
    move: (walletId: string, destinationWalletId: string, whole: number, fee: number | null) =>
      save(
        fixtures.transfer({
          id: randomUUID(),
          walletId,
          destinationWalletId,
          amount: rupiah(whole),
          fee: fee === null ? null : rupiah(fee),
        }),
      ),
    names: async (rows = 'records WHERE deleted_at IS NULL') =>
      (await database.all<{ name: string }>(`SELECT name FROM ${rows} ORDER BY name`)).map(
        (row) => row.name,
      ),
    change: async (id: string, whole: number, values: Partial<EntryInput> = {}) => {
      const record = await getRecord(context, id);
      if (record?.kind !== 'expense') throw new Error('The record is not an expense.');
      const { name: title, wallet, category, date } = record;
      const same = { id, name: title, walletId: wallet.id, categoryId: category.id, date };
      const input = { ...same, amount: rupiah(whole), ...values } as Partial<EntryInput>;
      await changeRecord(context, fixtures.expense(input));
    },
    unsent: () => getUnsentCount(context),
    sync: () => syncNow(context),
    state: async () =>
      (await database.first<{ state: string }>('SELECT state FROM sync_state'))?.state ?? null,
    problems: () =>
      database.all<{ kind: string; phone: string | null }>(
        'SELECT kind, phone_id AS phone FROM sync_problems ORDER BY id',
      ),
    count: async (rows: string) =>
      (await database.first<{ total: number }>(`SELECT count(*) AS total FROM ${rows}`))?.total,
  };
}

export const typedGroups = (code: string, asked: readonly number[]) =>
  asked.map((group) => code.split(' ')[group] ?? '');

export async function startSync({ context, name }: Pick<Phone, 'context' | 'name'>) {
  const { code, asked } = await prepareStart(context, name);
  await finishStart(context, { asked, typed: typedGroups(code, asked) });
  return code;
}

export async function idOf({ context }: Phone): Promise<string> {
  return (await listPhones(context)).find(({ isThisPhone }) => isThisPhone)?.id ?? '';
}

export async function replaceCode({ context }: Phone, removedPhone?: string) {
  const step = { password: PASSWORD, purpose: 'new_keys', phoneId: removedPhone } as const;
  const permission = await checkPassword(context, step);
  const { code, asked } = await prepareNewCode(context);
  const answer = { asked, typed: typedGroups(code, asked) };
  await saveNewCode(context, { answer, permission, removedPhone });
  return code;
}

export async function addEachType({ context, fixtures, ...phone }: Phone) {
  const cash = await phone.addWallet('Saldo pribadi', 12_345_678);
  const bank = await phone.addWallet('Bank Melati', 500_000, { type: 'bank' });
  const empty = await phone.addWallet('Amplop lama', 0);
  await archiveWallet(context, empty);
  const own = randomUUID();
  const category = { id: own, type: 'expense', name: 'Kopi kantor', icon: 'coffee' } as const;
  await addCategory(context, category, testNames);
  await phone.spend(cash, 'Kopi Anggrek', 20_000, { categoryId: own });
  await phone.receive(bank, 'Gaji Desember', 3_000_000);
  await phone.move(bank, cash, 50_000, 2_500);
  await phone.spend(cash, 'Belanja bulanan', 100_000, {
    parts: [
      { categoryId: fixtures.category('food'), amount: rupiah(60_000) },
      { categoryId: own, amount: rupiah(40_000) },
    ],
  });
  const shownRealBalance = rupiah(1_000_000);
  await saveAdjustment(context, { id: randomUUID(), walletId: cash, shownRealBalance });
  await addFavorite(context, { id: randomUUID(), type: 'expense', name: 'Bubur ayam' });
  const changed = await phone.spend(cash, 'Bensin motor', 30_000);
  await phone.change(changed, 45_000);
  await deleteRecord(context, await phone.spend(cash, 'Parkir', 5_000));
}

export async function mustSync(...phones: readonly Phone[]) {
  for (const { name, sync } of phones) {
    const outcome = await sync();
    if (outcome.code !== 'done') throw new Error(`${name}: ${JSON.stringify(outcome)}`);
  }
}

interface HistoryRow {
  entry_id: string;
  value_before: string | null;
  value_after: string | null;
}

const allHistory = `
  SELECT entry_id, entity, entity_id, changed_at, value_before, value_after FROM change_log
  WHERE value_before IS NOT NULL OR entity_id NOT IN (
    SELECT id FROM categories WHERE built_in_key IS NOT NULL
  ) ORDER BY entry_id`;

const readJson = (text: string | null) => (text === null ? null : (JSON.parse(text) as unknown));

export async function readData({ context }: Phone) {
  const { database } = context;
  const all = (columns: string, rows: string) =>
    database.all(`SELECT ${columns} FROM ${rows} ORDER BY 1, 2`);
  const wallets = [...(await listWallets(context)), ...(await listArchivedWallets(context))];
  return {
    wallets: await all('*', 'wallets'),
    balances: Object.fromEntries(wallets.map(({ id, balance }) => [id, balance.amount]).sort()),
    builtIns: await all(
      'id, name, icon, archived_at, shown_name',
      'categories WHERE built_in_key IS NOT NULL',
    ),
    categories: await all('*', 'categories WHERE built_in_key IS NULL'),
    records: await all('*', 'records'),
    parts: await all('record_id, position, category_id, amount', 'record_parts'),
    favorites: await all('*', 'favorites'),
    history: (await database.all<HistoryRow>(allHistory)).map((row) => ({
      ...row,
      value_before: readJson(row.value_before),
      value_after: readJson(row.value_after),
    })),
  };
}

export async function createTeam() {
  const server = await SyncServer.create();
  const network = new Network(server);
  let accountCount = 0;

  const proveEmail = async (email: string) => {
    const letter = server.readLetters().findLast((text) => text.includes(email)) ?? '';
    const token = /email-proof#([\w-]+)/.exec(letter.replace(/=\r?\n/g, ''))?.[1];
    const { status } = await fetch(`${server.address}/v1/email-proofs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (status !== 204) throw new Error(`The proof of the email failed with ${status}.`);
  };

  const signUp = async ({ context }: Phone): Promise<Credentials> => {
    accountCount += 1;
    if (accountCount % ACCOUNTS_IN_ONE_RUN === 0) await server.restart();
    const credentials = { email: `sari-${accountCount}@example.com`, password: PASSWORD };
    await makeAccount(context, credentials);
    await proveEmail(credentials.email);
    return credentials;
  };

  return {
    server,
    network,
    signUp,
    async join(phone: Phone, credentials: Credentials, code: string) {
      await signIn(phone.context, credentials);
      await openWithCode(phone.context, { text: code, phoneName: phone.name });
    },
    async pair(prepare?: (first: Phone) => Promise<unknown>) {
      const first = await createPhone('HP A');
      const second = await createPhone('HP B');
      await prepare?.(first);
      const credentials = await signUp(first);
      const code = await startSync(first);
      await mustSync(first);
      await this.join(second, credentials, code);
      await mustSync(second, first);
      return { first, second, credentials, code };
    },
  };
}

export type Team = Awaited<ReturnType<typeof createTeam>>;

export function startTeam(): Team {
  let team: Team | null = null;
  beforeAll(async () => {
    team = await createTeam();
  }, 200_000);
  afterEach(() => team?.network.goOnline());
  afterAll(() => team?.server.stop());
  return new Proxy({} as Team, {
    get: (_, name) => team && Reflect.get(team, name),
  });
}
