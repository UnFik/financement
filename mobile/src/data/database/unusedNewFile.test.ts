import {
  deleteOldFiles,
  openDatabase,
  replaceDatabase,
  startNewDatabase,
  type FillDatabase,
} from '@/data/database/openDatabase';
import type { Database } from '@/data/database/types';
import { createCipherPhone } from '@/test/cipherPhone';

const FIRST = 'personal-finance-1.db';
const SECOND = 'personal-finance-2.db';
const CURRENT = 'database-file-number';
const TO_DELETE = 'database-files-to-delete';
const tables = ['CREATE TABLE notes (text TEXT);'];

type CipherPhone = ReturnType<typeof createCipherPhone>;

async function addNote(database: Database, text: string): Promise<void> {
  await database.run('INSERT INTO notes (text) VALUES (?)', [text]);
}

const notes = async (database: Database) =>
  (await database.all<{ text: string }>('SELECT text FROM notes')).map(({ text }) => text);

const fill: FillDatabase = (database) => addNote(database, 'server');
const failedFill: FillDatabase = async (database) => {
  await fill(database);
  throw new Error('no internet');
};

async function phoneWithNote() {
  const phone = createCipherPhone(tables);
  const { database } = await openDatabase(phone.options);
  await addNote(database, 'own');
  phone.failAt(null);
  return { phone, database };
}

async function start(phone: CipherPhone): Promise<Database> {
  phone.restart();
  await deleteOldFiles(phone.options).catch(() => undefined);
  return (await openDatabase(phone.options)).database;
}

const keysOf = ({ store }: CipherPhone) =>
  [...store.keys()].filter((name) => name.startsWith('database-key-')).sort();

function expectOnly(phone: CipherPhone, number: number) {
  expect([...phone.files.keys()]).toEqual([`personal-finance-${number}.db`]);
  expect(keysOf(phone)).toEqual([`database-key-${number}`]);
  expect(phone.store.get(TO_DELETE) ?? '').toBe('');
}

const isUnusedAndEmpty = ({ files, store }: CipherPhone, name: string) =>
  !store.has('database-key-2') &&
  files.get(name)?.connection.prepare('SELECT count(*) AS total FROM sqlite_master').get()
    ?.total === 0;

async function listSteps() {
  const { phone } = await phoneWithNote();
  await replaceDatabase(phone.options, fill);
  return [...phone.steps];
}

describe('a new file that the app filled but did not use', () => {
  it.each([
    ['before', true],
    ['after', true],
    ['before', false],
    ['after', false],
  ] as const)(
    'DATA-4: goes away at the next start, for a trouble %s each step (stop: %s)',
    async (when, isStop) => {
      const steps = await listSteps();
      const listed = steps.indexOf(`save ${TO_DELETE}`) + 1;
      const results = new Set<string>();
      for (const [index, name] of steps.entries()) {
        const step = index + 1;
        const { phone } = await phoneWithNote();
        phone.failAt({ step, when, isStop });
        await replaceDatabase(phone.options, fill).catch(() => undefined);
        const current = Number(phone.store.get(CURRENT) ?? '1');
        const isChanged = current > 1;
        const opened = await start(phone);
        expect([name, await notes(opened)]).toEqual([name, [isChanged ? 'server' : 'own']]);
        if (step <= listed && current !== 2 && phone.files.has(SECOND)) {
          expect(isUnusedAndEmpty(phone, SECOND)).toBe(true);
          phone.files.delete(SECOND);
        }
        expectOnly(phone, current);
        results.add(isChanged ? 'new' : 'old');
      }
      expect([...results].sort()).toEqual(['new', 'old']);
    },
  );

  it('DATA-4: three failed tries leave no file and no key', async () => {
    const { phone, database } = await phoneWithNote();
    for (let count = 0; count < 3; count += 1) {
      await expect(replaceDatabase(phone.options, failedFill)).rejects.toThrow('no internet');
    }
    expect([...phone.files.keys()]).toHaveLength(4);
    expect(phone.store.get(TO_DELETE)).toBe('2,3,4');
    expect(await notes(database)).toEqual(['own']);
    expect(await notes(await start(phone))).toEqual(['own']);
    expectOnly(phone, 1);
  });

  it('DATA-4: three stopped tries leave no file and no key', async () => {
    const { phone } = await phoneWithNote();
    const steps = await listSteps();
    for (let count = 0; count < 3; count += 1) {
      phone.restart();
      phone.failAt({ step: steps.indexOf(`save ${CURRENT}`) + 12, when: 'after', isStop: true });
      await expect(replaceDatabase(phone.options, fill)).rejects.toThrow();
    }
    expect(await notes(await start(phone))).toEqual(['own']);
    expectOnly(phone, 1);
  });

  it('DATA-4: a good try after a failed try leaves only the file in use', async () => {
    const { phone } = await phoneWithNote();
    await expect(replaceDatabase(phone.options, failedFill)).rejects.toThrow('no internet');
    await replaceDatabase(phone.options, fill);
    expect(phone.store.get(TO_DELETE)).toBe('2,1');
    expect(await notes(await start(phone))).toEqual(['server']);
    expectOnly(phone, 3);
  });

  it('decision 62: "Mulai baru" after a failed try keeps only the old file', async () => {
    const { phone } = await phoneWithNote();
    await expect(replaceDatabase(phone.options, failedFill)).rejects.toThrow('no internet');
    await startNewDatabase(phone.options);
    expect(await notes(await start(phone))).toEqual([]);
    expect([...phone.files.keys()].sort()).toEqual([FIRST, 'personal-finance-3.db']);
    expect(keysOf(phone)).toEqual(['database-key-1', 'database-key-3']);
  });
});

describe('the file in use', () => {
  it('DATA-4: a deletion that starts during the fill waits for the change', async () => {
    const { phone, database } = await phoneWithNote();
    let deletion: Promise<void> | undefined;
    const next = await replaceDatabase(phone.options, async (target) => {
      deletion = deleteOldFiles(phone.options);
      await new Promise((resolve) => setTimeout(resolve, 5));
      await fill(target);
    });
    await database.close();
    await deletion?.catch(() => undefined);
    expect(phone.files.has(SECOND)).toBe(true);
    expect(phone.store.has('database-key-2')).toBe(true);
    expect(await notes(next.database)).toEqual(['server']);
    expect(await notes(await start(phone))).toEqual(['server']);
    expectOnly(phone, 2);
  });

  it('DATA-4: two changes at the same time take two files', async () => {
    const { phone } = await phoneWithNote();
    await Promise.all([
      replaceDatabase(phone.options, fill),
      replaceDatabase(phone.options, (target) => addNote(target, 'second')),
    ]);
    expect(await notes(await start(phone))).toEqual(['second']);
    expectOnly(phone, 3);
  });

  it.each([null, 'text', '-1', '0', '1.5', ''])(
    'DATA-4: a lost or damaged number (%s) deletes no file and forgets the list',
    async (current) => {
      const { phone } = await phoneWithNote();
      await replaceDatabase(phone.options, fill);
      phone.store.set(TO_DELETE, '1,2');
      if (current === null) phone.store.delete(CURRENT);
      else phone.store.set(CURRENT, current);
      phone.restart();
      await deleteOldFiles(phone.options);
      expect([...phone.files.keys()]).toEqual([FIRST, SECOND]);
      expect(keysOf(phone)).toEqual(['database-key-1', 'database-key-2']);
      expect(phone.store.get(TO_DELETE)).toBe('');
    },
  );

  it('DATA-4: a change after a lost number does not put an old list in use again', async () => {
    const { phone } = await phoneWithNote();
    await replaceDatabase(phone.options, fill);
    phone.store.set(TO_DELETE, '1,2');
    phone.store.delete(CURRENT);
    phone.restart();
    await replaceDatabase(phone.options);
    await start(phone);
    expect([...phone.files.keys()]).toEqual([SECOND, 'personal-finance-3.db']);
  });

  it('DATA-4: a file with contents and without a key is never put in the list', async () => {
    const { phone } = await phoneWithNote();
    const { database } = await replaceDatabase(phone.options, fill);
    await database.close();
    phone.store.delete('database-key-2');
    phone.store.set(CURRENT, '1');
    phone.store.set(TO_DELETE, '');
    phone.restart();
    await replaceDatabase(phone.options);
    await start(phone);
    expect([...phone.files.keys()]).toEqual([SECOND, 'personal-finance-3.db']);
  });
});
