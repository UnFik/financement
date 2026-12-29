import { randomUUID } from 'node:crypto';
import {
  deleteOldFiles,
  openDatabase,
  replaceDatabase,
  startNewDatabase,
  type OpenedDatabase,
} from '@/data/database/openDatabase';
import type { Database } from '@/data/database/types';
import { migrations } from '@/data/migrations';
import { createCipherPhone } from '@/test/cipherPhone';
import { deleteAndSignOut } from './signOut';
import { testNames } from './testNames';

const FIRST = 'personal-finance-1.db';
const KEY = 'database-key-1';
const CURRENT = 'database-file-number';
const TO_DELETE = 'database-files-to-delete';

type CipherPhone = ReturnType<typeof createCipherPhone>;

const smallTables = [
  `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
   CREATE TABLE account (account_id TEXT, session TEXT);
   CREATE TABLE sync_sign_outs (session TEXT, account_id TEXT, address TEXT);`,
];

const contextOf = (database: Database) => ({
  database,
  now: Date.now,
  newId: randomUUID,
  timeZone: () => 'Asia/Jakarta',
  builtInNames: testNames,
  isEncrypted: true,
});

const addNote = (database: Database, key: string) =>
  database.run("INSERT INTO settings (key, value) VALUES (?, '1')", [key]);

const notes = async (database: Database) =>
  (await database.all<{ key: string }>("SELECT key FROM settings WHERE key LIKE 'note%'"))
    .map(({ key }) => key)
    .sort();

const notesInFile = (phone: CipherPhone, name: string) =>
  phone.files
    .get(name)
    ?.connection.prepare("SELECT key FROM settings WHERE key LIKE 'note%' ORDER BY key")
    .all()
    .map(({ key }) => key);

async function phoneWithNote(tables: readonly string[] = smallTables) {
  const phone = createCipherPhone(tables);
  const { database } = await openDatabase(phone.options);
  await addNote(database, 'note-1');
  return { phone, database };
}

async function start(phone: CipherPhone): Promise<Database> {
  phone.restart();
  await deleteOldFiles(phone.options).catch(() => undefined);
  return (await openDatabase(phone.options)).database;
}

const signOut = ({ options }: CipherPhone, database: Database) =>
  deleteAndSignOut(contextOf(database), async () => {
    const opened = await replaceDatabase(options);
    return { context: contextOf(opened.database), deleteOld: () => deleteOldFiles(options) };
  });

async function listSteps() {
  const { phone, database } = await phoneWithNote();
  phone.failAt(null);
  await signOut(phone, database);
  return phone.steps.map((name, index) => ({ name, step: index + 1 }));
}

function expectOnlyNewFile({ files, store }: CipherPhone, number = '2') {
  expect([files.has(FIRST), files.has(`personal-finance-${number}.db`)]).toEqual([false, true]);
  expect([store.has(KEY), store.get(CURRENT), store.get(TO_DELETE)]).toEqual([false, number, '']);
}

describe('the old file after "Keluar dan hapus dari HP"', () => {
  it('SINK-9: goes away with its key, after the change to the new file', async () => {
    const { phone, database } = await phoneWithNote(migrations);
    phone.failAt(null);
    const next = await signOut(phone, database);
    expectOnlyNewFile(phone);
    expect(await notes(next.context.database)).toEqual([]);
    const changed = phone.steps.lastIndexOf(`save ${CURRENT}`);
    expect(phone.steps[changed - 1]).toBe(`save ${TO_DELETE}`);
    const order = [
      `${FIRST} DELETE FROM "records"`,
      `close ${FIRST}`,
      `remove ${KEY}`,
      `delete ${FIRST}`,
    ].map((name) => phone.steps.indexOf(name));
    order.unshift(changed);
    expect(order).toEqual([...order].sort((one, other) => one - other));
    expect(order).not.toContain(-1);
    await addNote(next.context.database, 'note-new');
    expect(await notes(await start(phone))).toEqual(['note-new']);
  });

  it.each(['before', 'after'] as const)(
    'SINK-9: a stop %s each step leaves the full old file or no old file',
    async (when) => {
      const steps = await listSteps();
      const results = new Set<string>();
      for (const { name, step } of steps) {
        const { phone, database } = await phoneWithNote();
        phone.failAt({ step, when, isStop: true });
        await signOut(phone, database).catch(() => undefined);
        const isChanged = phone.store.get(CURRENT) === '2';
        const opened = await start(phone);
        if (isChanged) expectOnlyNewFile(phone);
        else {
          expect([name, await notes(opened)]).toEqual([name, ['note-1']]);
          expect(phone.store.has(KEY)).toBe(true);
          expect(phone.store.get(TO_DELETE) ?? '').toBe('');
        }
        await addNote(opened, 'note-later');
        const later = isChanged ? ['note-later'] : ['note-1', 'note-later'];
        expect(await notes(await start(phone))).toEqual(later);
        results.add(isChanged ? 'new file' : 'old file');
      }
      expect([...results].sort()).toEqual(['new file', 'old file']);
    },
  );

  it.each(['before', 'after'] as const)(
    'SINK-9: one failure %s each step never deletes the file in use',
    async (when) => {
      const steps = await listSteps();
      const canFail = ({ name }: { name: string }) => when === 'before' || !/BEGIN/.test(name);
      for (const { name, step } of steps.filter(canFail)) {
        const { phone, database } = await phoneWithNote();
        phone.failAt({ step, when, isStop: false });
        const next = await signOut(phone, database).catch(() => null);
        const inUse = next?.context.database ?? database;
        await addNote(inUse, 'note-later');
        const expected = next ? ['note-later'] : ['note-1', 'note-later'];
        expect([name, await notes(await start(phone))]).toEqual([name, expected]);
        if (next) expectOnlyNewFile(phone, phone.store.get(CURRENT));
      }
    },
  );

  it('SINK-9: a stop in the deletion at the next start is completed at the start after it', async () => {
    const stopped = async (step: number) => {
      const { phone } = await phoneWithNote();
      await replaceDatabase(phone.options);
      phone.restart();
      phone.failAt({ step, when: 'after', isStop: true });
      await deleteOldFiles(phone.options).catch(() => undefined);
      return phone;
    };
    const isFull = ({ steps }: CipherPhone, step: number) => steps.length < step;
    for (let step = 1; ; step += 1) {
      const phone = await stopped(step);
      const isDone = isFull(phone, step);
      expect(await notes(await start(phone))).toEqual([]);
      expectOnlyNewFile(phone);
      if (isDone) break;
    }
  });
});

describe('the files that stay', () => {
  it('SINK-9: the number of the current file only goes away', async () => {
    const { phone } = await phoneWithNote();
    phone.store.set(TO_DELETE, '1');
    expect(await notes(await start(phone))).toEqual(['note-1']);
    expect([phone.store.get(TO_DELETE), phone.store.has(KEY)]).toEqual(['', true]);
    expect(phone.steps.filter((step) => /^(delete|remove)/.test(step))).toEqual([]);
  });

  it.each(['1', '2', '7', 'text', '-1', '0', '1.5', ',,'])(
    'SINK-9: deletes nothing when the number is "%s" and the current number is lost or damaged',
    async (number) => {
      for (const current of [null, 'text']) {
        const { phone } = await phoneWithNote();
        if (current) phone.store.set(CURRENT, current);
        phone.store.set(TO_DELETE, number);
        phone.restart();
        await deleteOldFiles(phone.options);
        expect(notesInFile(phone, FIRST)).toEqual(['note-1']);
        expect(phone.store.has(KEY)).toBe(true);
      }
    },
  );

  it('SINK-9: deletes nothing when the key store cannot be read', async () => {
    const { phone } = await phoneWithNote();
    phone.store.set(TO_DELETE, '1');
    phone.options.keyStore.read = () => Promise.reject(new Error('locked'));
    await expect(deleteOldFiles(phone.options)).rejects.toThrow('key_store_unavailable');
    expect(notesInFile(phone, FIRST)).toEqual(['note-1']);
  });

  it('decision 62: "Mulai baru" keeps the old file, also after an earlier stop', async () => {
    const { phone } = await phoneWithNote();
    phone.store.set(TO_DELETE, '1');
    phone.store.set(KEY, 'f'.repeat(64));
    phone.restart();
    await expect(openDatabase(phone.options)).rejects.toThrow('database_unreadable');
    const { database }: OpenedDatabase = await startNewDatabase(phone.options);
    await addNote(database, 'note-new');
    expect(await notes(await start(phone))).toEqual(['note-new']);
    expect(notesInFile(phone, FIRST)).toEqual(['note-1']);
    expect(phone.store.has(KEY)).toBe(true);
  });

  it('decision 62, SINK-9: a later deletion keeps the file of "Mulai baru"', async () => {
    const { phone } = await phoneWithNote();
    const { database } = await startNewDatabase(phone.options);
    await signOut(phone, database);
    await start(phone);
    expect([...phone.files.keys()]).toEqual([FIRST, 'personal-finance-3.db']);
    expect(notesInFile(phone, FIRST)).toEqual(['note-1']);
  });

  it('SINK-9: a file that cannot be deleted does not stop the start and waits', async () => {
    const { phone, database } = await phoneWithNote();
    const { deleteFile } = phone.options;
    phone.options.deleteFile = () => Promise.reject(new Error('busy'));
    const next = await signOut(phone, database);
    await signOut(phone, next.context.database);
    expect(phone.store.get(TO_DELETE)).toBe('1,2');
    expect(await notes(await start(phone))).toEqual([]);
    expect([phone.store.has(KEY), phone.store.has('database-key-2')]).toEqual([false, false]);
    phone.options.deleteFile = deleteFile;
    await start(phone);
    expect([...phone.files.keys()]).toEqual(['personal-finance-3.db']);
    expect(phone.store.get(TO_DELETE)).toBe('');
  });
});
