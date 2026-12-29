import { randomUUID } from 'node:crypto';
import type { DataContext } from '@/data/context';
import { deleteOldFiles, openDatabase, replaceDatabase } from '@/data/database/openDatabase';
import type { Database } from '@/data/database/types';
import { migrations } from '@/data/migrations';
import { accountTable } from '@/data/migrations/004-account';
import { DomainError } from '@/domain/errors';
import { createCipherPhone } from '@/test/cipherPhone';
import {
  checkAccount,
  deleteAccount,
  getAccount,
  signIn,
  type DeletionChoice,
  type ReplaceData,
} from './accountRepository';
import {
  accountAnswer,
  createTestServer,
  EMAIL,
  PASSWORD,
  PERMISSION,
  refusal,
  sessionAnswer,
} from './testServer';

const FIRST = 'personal-finance-1.db';
const KEY = 'database-key-1';
const CURRENT = 'database-file-number';
const TO_DELETE = 'database-files-to-delete';
const LATER = { session: 'L'.repeat(43), account_id: 'B'.repeat(22), address: 'http://127.0.0.1' };

const correct = { status: 200, body: accountAnswer() };
const gone = refusal(401, 'account_deleted');
const deleted = { email: EMAIL, endReason: 'account_deleted', deletionChoice: 'delete' };

const smallTables = [
  `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
   CREATE TABLE sync_sign_outs (session TEXT PRIMARY KEY, account_id TEXT, address TEXT);
   ${accountTable}`,
];

type CipherPhone = ReturnType<typeof createCipherPhone>;
type Server = ReturnType<typeof createTestServer>;

const contextOf = (database: Database): DataContext => ({
  database,
  now: Date.now,
  newId: randomUUID,
  timeZone: () => 'Asia/Jakarta',
});

const replaceOn =
  ({ options }: CipherPhone): ReplaceData =>
  async (fill) => {
    await replaceDatabase(options, fill);
    return { deleteOld: () => deleteOldFiles(options) };
  };

const addNote = (database: Database, key: string) =>
  database.run("INSERT INTO settings (key, value) VALUES (?, '1')", [key]);

const notes = async ({ database }: DataContext) =>
  (await database.all<{ key: string }>("SELECT key FROM settings WHERE key LIKE 'note%'")).map(
    ({ key }) => key,
  );

const laterSessions = ({ database }: DataContext) =>
  database.all('SELECT session, account_id, address FROM sync_sign_outs');

async function signedInPhone(tables: readonly string[] = smallTables) {
  const server = createTestServer({
    'POST /v1/sessions': sessionAnswer(),
    'GET /v1/account': [correct, gone],
    'DELETE /v1/account': { status: 204 },
  });
  const phone = createCipherPhone(tables);
  const context = contextOf((await openDatabase(phone.options)).database);
  await addNote(context.database, 'note-1');
  await context.database.run(
    'INSERT INTO sync_sign_outs (session, account_id, address) VALUES (?, ?, ?)',
    [LATER.session, LATER.account_id, LATER.address],
  );
  await signIn(context, { email: EMAIL, password: PASSWORD });
  phone.failAt(null);
  return { phone, context, server };
}

async function start(phone: CipherPhone): Promise<DataContext> {
  phone.restart();
  await deleteOldFiles(phone.options).catch(() => undefined);
  return contextOf((await openDatabase(phone.options)).database);
}

const remove = (phone: CipherPhone, context: DataContext, choice: DeletionChoice = 'delete') =>
  deleteAccount(context, { permission: PERMISSION, choice }, replaceOn(phone));

const isDeletedOnServer = (server: Server) => server.sent('DELETE /v1/account').length > 0;

async function listSteps(choice: DeletionChoice = 'delete') {
  const { phone, context } = await signedInPhone();
  await remove(phone, context, choice);
  return phone.steps.map((name, index) => ({ name, step: index + 1 }));
}

function expectNoOldFile({ files, store }: CipherPhone) {
  expect([files.has(FIRST), store.has(KEY), store.get(TO_DELETE)]).toEqual([false, false, '']);
  expect(files.has(`personal-finance-${store.get(CURRENT)}.db`)).toBe(true);
  expect(store.has(`database-key-${store.get(CURRENT)}`)).toBe(true);
}

function expectOldFile({ files, store }: CipherPhone) {
  expect([files.has(FIRST), store.has(KEY)]).toEqual([true, true]);
  expect([store.get(CURRENT) ?? '1', store.get(TO_DELETE) ?? '']).toEqual(['1', '']);
}

afterEach(() => jest.restoreAllMocks());

describe('the old file after the deletion of the account with "delete"', () => {
  it('DATA-4: goes away with its key after the change, and the new file knows the end', async () => {
    const { phone, context } = await signedInPhone(migrations);
    await remove(phone, context);
    expectNoOldFile(phone);
    const filled = phone.steps.findIndex((step) =>
      step.startsWith('personal-finance-2.db INSERT INTO account'),
    );
    const findStep = (name: string) =>
      phone.steps.findIndex((step, index) => index >= filled && step.startsWith(name));
    const order = [
      'personal-finance-2.db INSERT INTO account',
      `save ${TO_DELETE}`,
      `save ${CURRENT}`,
      `${FIRST} DELETE FROM "records"`,
      `close ${FIRST}`,
      `remove ${KEY}`,
      `delete ${FIRST}`,
    ].map(findStep);
    expect(order).toEqual([...order].sort((one, other) => one - other));
    expect(order).not.toContain(-1);
    const next = await start(phone);
    expect(await getAccount(next)).toMatchObject(deleted);
    expect(await checkAccount(next, replaceOn(phone))).toBe('ended');
    expect(await notes(next)).toEqual([]);
    expect(await laterSessions(next)).toEqual([LATER]);
    expect(phone.store.get(CURRENT)).toBe('2');
  });

  it.each(['before', 'after'] as const)(
    'DATA-4: a stop %s each step is completed after a new start',
    async (when) => {
      const results = new Set<string>();
      for (const { name, step } of await listSteps()) {
        const { phone, context, server } = await signedInPhone();
        phone.failAt({ step, when, isStop: true });
        await remove(phone, context).catch(() => undefined);
        const isDeleted = isDeletedOnServer(server);
        const isChanged = phone.store.get(CURRENT) === '2';
        server.set('GET /v1/account', isDeleted ? gone : correct);
        const next = await start(phone);
        if (isChanged) {
          expectNoOldFile(phone);
          expect([name, await getAccount(next)]).toMatchObject([name, deleted]);
        } else {
          expectOldFile(phone);
          expect([name, await notes(next)]).toEqual([name, ['note-1']]);
        }
        const answer = await checkAccount(next, replaceOn(phone));
        expect([name, answer]).toEqual([name, isDeleted ? 'ended' : 'waits_for_proof']);
        const last = await start(phone);
        if (isDeleted) {
          expectNoOldFile(phone);
          expect([name, await getAccount(last)]).toMatchObject([name, deleted]);
          expect(await notes(last)).toEqual([]);
          expect(await laterSessions(last)).toEqual([LATER]);
        } else {
          expectOldFile(phone);
          expect(await getAccount(last)).toMatchObject({ endReason: null, deletionChoice: null });
          expect(await notes(last)).toEqual(['note-1']);
        }
        await addNote(last.database, 'note-later');
        expect(await notes(await start(phone))).toContain('note-later');
        results.add(isChanged ? 'new file' : isDeleted ? 'completed later' : 'not deleted');
      }
      expect([...results].sort()).toEqual(['completed later', 'new file', 'not deleted']);
    },
  );

  it.each(['before', 'after'] as const)(
    'DATA-4: one failure %s each step never deletes the file in use',
    async (when) => {
      const canFail = ({ name }: { name: string }) => when === 'before' || !/BEGIN/.test(name);
      for (const { name, step } of (await listSteps()).filter(canFail)) {
        const { phone, context, server } = await signedInPhone();
        phone.failAt({ step, when, isStop: false });
        await remove(phone, context).catch(() => undefined);
        const isDeleted = isDeletedOnServer(server);
        server.set('GET /v1/account', isDeleted ? gone : correct);
        const next = await start(phone);
        await checkAccount(next, replaceOn(phone));
        const last = await start(phone);
        expect([name, await notes(last)]).toEqual([name, isDeleted ? [] : ['note-1']]);
        if (isDeleted) {
          expectNoOldFile(phone);
          expect(await getAccount(last)).toMatchObject(deleted);
        } else expectOldFile(phone);
      }
    },
  );

  it('DATA-4: a new file that cannot be made keeps the old file, and the next check completes', async () => {
    const { phone, context } = await signedInPhone();
    const full: ReplaceData = () => Promise.reject(new DomainError('key_store_unavailable'));
    await expect(
      deleteAccount(context, { permission: PERMISSION, choice: 'delete' }, full),
    ).rejects.toThrow('key_store_unavailable');
    expect(await notes(context)).toEqual(['note-1']);
    expect(await getAccount(context)).toMatchObject({ endReason: null, deletionChoice: 'delete' });
    expect(await checkAccount(context, replaceOn(phone))).toBe('ended');
    expectNoOldFile(phone);
  });

  it('SINK-13: a newer session keeps its file', async () => {
    const { phone, context, server } = await signedInPhone();
    server.set('POST /v1/sessions', sessionAnswer(false, 'N'.repeat(43)));
    const answer = server.fetchMock.getMockImplementation();
    server.fetchMock.mockImplementation(async (address, init) => {
      if (init?.method === 'DELETE') await signIn(context, { email: EMAIL, password: PASSWORD });
      return answer?.(address, init) as Promise<Response>;
    });
    await remove(phone, context);
    expect(isDeletedOnServer(server)).toBe(true);
    expectOldFile(phone);
    expect(await notes(context)).toEqual(['note-1']);
    expect(await getAccount(context)).toMatchObject({ endReason: null, deletionChoice: null });
  });
});

describe('the file after the deletion of the account with "keep"', () => {
  const changesFiles = (step: string) => /^(save|remove|delete|close)/.test(step);

  it.each(['before', 'after'] as const)(
    'decision 143: a stop %s each step deletes nothing',
    async (when) => {
      const steps = await listSteps('keep');
      expect(steps.filter(({ name }) => changesFiles(name))).toEqual([]);
      for (const { step } of steps) {
        const { phone, context, server } = await signedInPhone();
        phone.failAt({ step, when, isStop: true });
        await remove(phone, context, 'keep').catch(() => undefined);
        server.set('GET /v1/account', isDeletedOnServer(server) ? gone : correct);
        const next = await start(phone);
        await checkAccount(next, replaceOn(phone));
        const changes = phone.steps.filter(changesFiles);
        expect(
          changes.filter((name) => !/^close (:memory:|personal-finance-1)/.test(name)),
        ).toEqual([]);
        const last = await start(phone);
        expectOldFile(phone);
        expect(await notes(last)).toEqual(['note-1']);
        expect(await laterSessions(last)).toEqual([LATER]);
      }
    },
  );

  it('DATA-4: a deletion on another phone deletes nothing here', async () => {
    const { phone, context, server } = await signedInPhone();
    server.set('GET /v1/account', gone);
    expect(await checkAccount(context, replaceOn(phone))).toBe('ended');
    expectOldFile(phone);
    expect(await notes(context)).toEqual(['note-1']);
  });
});
