import { getAccount, signIn } from '@/data/server/accountRepository';
import { noConnection } from '@/test/sync/network';
import {
  createPhone,
  idOf,
  mustSync,
  readData,
  startSync,
  startTeam,
  type Credentials,
  type Phone,
} from '@/test/sync/phones';
import { checkPassword } from './listSteps';
import { listPhones } from './phones';
import { deleteAndSignOut, keepAndSignOut, stopSync } from './signOut';
import { checkCopy } from './start';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const endSession = 'DELETE /v1/sessions/current';

const accountOf = async ({ context }: Phone) => {
  const row = await context.database.first<{ id: string }>('SELECT account_id AS id FROM account');
  const bytes = Buffer.from((row?.id ?? '').replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  return `x'${bytes.toString('hex')}'`;
};

const countOnServer = async (table: string, account: string) => {
  const rows = await team.server.read<{ total: number }>(
    `SELECT count(*) AS total FROM ${table} WHERE account_id = ${account}`,
  );
  return rows[0]?.total;
};

const pairWithCash = () =>
  team.pair(async (phone) => {
    const wallet = await phone.addWallet('Tunai', 1_000_000);
    for (let count = 1; count <= 40; count += 1) await phone.spend(wallet, `Kopi ${count}`, 1_000);
  });

async function cashOf({ context }: Phone) {
  const wallet = await context.database.first<{ id: string }>('SELECT id FROM wallets');
  return wallet?.id ?? '';
}

async function addTwoUnsent(phone: Phone) {
  const wallet = await cashOf(phone);
  await phone.spend(wallet, 'Roti', 5_000);
  await phone.spend(wallet, 'Teh', 4_000);
}

async function expectEmpty(phone: Phone) {
  const { database } = phone.context;
  const tables = await database.all<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%'",
  );
  for (const { name } of tables) expect([name, await phone.count(name)]).toEqual([name, 0]);
}

async function deleteFrom(phone: Phone) {
  const { database } = phone.context;
  const steps: string[] = [];
  const { close } = database;
  database.close = async () => void steps.push('close');
  const next = await deleteAndSignOut(phone.context, async () => ({
    ...(await createPhone(`${phone.name} baru`)),
    deleteOld: async () => void steps.push('delete'),
  }));
  expect(steps).toEqual(['close', 'delete']);
  await expectEmpty(phone);
  await close();
  return next;
}

const lastRoutes = (start: number) => team.network.sent.slice(start).map(({ route }) => route);

describe('"Keluar dan simpan di HP"', () => {
  it('SINK-9: without internet signs out immediately and sends one empty message later', async () => {
    const { first, second } = await pairWithCash();
    const account = await accountOf(first);
    team.network.goOffline();
    await addTwoUnsent(first);
    const start = team.network.sent.length;
    await keepAndSignOut(first.context);
    expect(await getAccount(first.context)).toBeNull();
    expect(await first.names()).toHaveLength(42);
    expect(await first.unsent()).toBe(2);
    expect(await first.sync()).toEqual({ code: 'not_ready' });

    team.network.goOnline();
    const before = await countOnServer('changes', account);
    const online = team.network.sent.length;
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    expect(lastRoutes(online)).toEqual([endSession]);
    const [message] = team.network.sent.slice(online);
    expect(message?.body).toBe('');
    expect(await countOnServer('changes', account)).toBe(before);
    expect(new Set(lastRoutes(start))).toEqual(new Set([endSession]));

    const { status } = await fetch(`${team.server.address}/v1/account`, {
      headers: message?.headers ?? {},
    });
    expect(status).toBe(401);
    await mustSync(second);
    expect(await second.names()).toHaveLength(40);
  });

  it('SINK-9, SINK-17: a later sign-in sends each kept change one time without a code', async () => {
    const { first, second, credentials } = await pairWithCash();
    const phone = await idOf(first);
    await addTwoUnsent(first);
    await keepAndSignOut(first.context);
    await first.sync();
    await first.spend(await cashOf(first), 'Kopi', 20_000);
    expect(await first.names()).toHaveLength(43);
    expect(await first.unsent()).toBe(3);

    await signIn(first.context, credentials);
    expect(await checkCopy(first.context)).toBe('open');
    const account = await accountOf(first);
    const before = (await countOnServer('changes', account)) ?? 0;
    await mustSync(first, second);
    expect(await countOnServer('changes', account)).toBe(before + 3);
    expect(await idOf(first)).toBe(phone);
    expect(await first.state()).toBe('active');
    expect(await readData(second)).toEqual(await readData(first));
  });

  it('SINK-23: the phone stays in the list', async () => {
    const { first, second } = await team.pair();
    await keepAndSignOut(second.context);
    await second.sync();
    await mustSync(first);
    expect(await listPhones(first.context)).toHaveLength(2);
  });

  it('SINK-9: a sync that runs at the sign-out sends no more changes', async () => {
    const { first } = await pairWithCash();
    const account = await accountOf(first);
    const before = await countOnServer('changes', account);
    await addTwoUnsent(first);
    team.network.on('GET /v1/copy/changes', async (_, pass) => {
      await keepAndSignOut(first.context);
      return pass();
    });
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    expect(await countOnServer('changes', account)).toBe(before);
    expect(await getAccount(first.context)).toBeNull();
    expect(await first.names()).toHaveLength(42);
    expect(await first.count('sync_sign_outs')).toBe(0);
  });

  it('SINK-9: repeats the later message until the server answers', async () => {
    const { first } = await team.pair();
    team.network.goOffline();
    await keepAndSignOut(first.context);
    team.network.goOnline();
    await team.server.pause();
    const start = team.network.sent.length;
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    team.network.on(endSession, async () => ({ status: 500, text: '' }), 2);
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    expect(await first.count('sync_sign_outs')).toBe(1);
    await team.server.start();
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    const sent = lastRoutes(start).length;
    expect(await first.count('sync_sign_outs')).toBe(0);
    await first.sync();
    expect(lastRoutes(start)).toHaveLength(sent);
    expect(await first.problems()).toEqual([]);
  });
});

describe('"Keluar dan hapus dari HP"', () => {
  it('SINK-9, SINK-23: with internet leaves the list and keeps the data of the others', async () => {
    const { first, second, code, credentials } = await pairWithCash();
    const data = await readData(first);
    await addTwoUnsent(second);
    const next = await deleteFrom(second);
    expect(await next.names()).toEqual([]);
    expect(await getAccount(next.context)).toBeNull();
    expect(await next.count('sync_sign_outs')).toBe(0);

    await mustSync(first);
    expect(await readData(first)).toEqual(data);
    expect(await listPhones(first.context)).toHaveLength(1);
    const notices = await first.context.database.all('SELECT kind FROM sync_notices');
    expect(notices).toContainEqual({ kind: 'phone_removed' });

    await signIn(next.context, credentials);
    expect(await checkCopy(next.context)).toBe('locked');
    await team.join(next, credentials, code);
    await mustSync(next);
    expect(await next.names()).toHaveLength(40);
  });

  it('SINK-9, SINK-23: without internet deletes immediately and stays in the list', async () => {
    const { first, second } = await pairWithCash();
    team.network.goOffline();
    await addTwoUnsent(second);
    const next = await deleteFrom(second);
    expect([await next.count('wallets'), await next.count('records')]).toEqual([0, 0]);
    expect([await next.count('sync_keys'), await next.count('sync_state')]).toEqual([0, 0]);

    team.network.goOnline();
    const start = team.network.sent.length;
    await next.sync();
    await next.sync();
    expect(lastRoutes(start)).toEqual([endSession]);
    expect(team.network.sent[start]?.body).toBe('');
    await mustSync(first);
    expect(await listPhones(first.context)).toHaveLength(2);
  });

  it('SINK-23: leaves also after a change of the list that this phone does not know', async () => {
    const { first, second, credentials, code } = await team.pair();
    const third = await createPhone('HP C');
    await team.join(third, credentials, code);
    await deleteFrom(second);
    await mustSync(first);
    expect((await listPhones(first.context)).map(({ name }) => name)).toHaveLength(2);
  });

  it('SINK-9: a new database that does not open deletes nothing', async () => {
    const { first } = await pairWithCash();
    const failed = deleteAndSignOut(first.context, () => Promise.reject(new Error('full')));
    await expect(failed).rejects.toThrow('full');
    expect(await first.names()).toHaveLength(40);
    await mustSync(first);
  });
});

describe('"Hentikan sinkronisasi"', () => {
  const askPermission = ({ context }: Phone, { password }: Credentials) =>
    checkPassword(context, { password, purpose: 'delete_copy' });
  const lettersTo = (email: string) =>
    team.server.readLetters().filter((letter) => letter.includes(email));

  it('SINK-10: deletes the copy, keeps the records and sends one email', async () => {
    const { first, second, credentials } = await pairWithCash();
    const data = await readData(first);
    const account = await accountOf(first);
    const letters = lettersTo(credentials.email).length;
    await stopSync(first.context, await askPermission(first, credentials));

    expect(await readData(first)).toEqual(data);
    expect(await getAccount(first.context)).toMatchObject({ endReason: null });
    expect(await first.state()).toBe('stopped');
    for (const table of ['copies', 'changes', 'sends', 'removed_changes']) {
      expect([table, await countOnServer(table, account)]).toEqual([table, 0]);
    }
    const added = lettersTo(credentials.email).slice(letters);
    expect(added).toHaveLength(1);
    expect(added[0]).not.toMatch(/Kopi|Tunai/);

    const start = team.network.sent.length;
    await first.spend(await cashOf(first), 'Kopi', 20_000);
    expect(await first.sync()).toEqual({ code: 'not_ready' });
    expect(lastRoutes(start)).toEqual([]);
    expect(await first.unsent()).toBe(0);

    await addTwoUnsent(second);
    expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'copy_replaced' });
    expect(await second.state()).toBe('copy_replaced');
    expect(await second.names()).toHaveLength(42);
    expect(await second.unsent()).toBe(2);
    const later = team.network.sent.length;
    expect(await second.sync()).toEqual({ code: 'not_ready' });
    expect(lastRoutes(later)).toEqual([]);
  });

  it('SINK-10: a wrong password or no internet changes nothing', async () => {
    const { first, second, credentials } = await pairWithCash();
    const wrong = askPermission(first, { ...credentials, password: 'bukan kata sandi ini' });
    await expect(wrong).rejects.toMatchObject({ code: 'password_wrong' });
    const permission = await askPermission(first, credentials);
    team.network.on('DELETE /v1/copy', noConnection);
    const stopped = stopSync(first.context, permission);
    await expect(stopped).rejects.toMatchObject({ code: 'no_connection' });
    expect(await first.state()).toBe('active');
    await addTwoUnsent(first);
    await mustSync(first, second);
    expect(await second.names()).toHaveLength(42);
  });

  it('SINK-10: a new start after the stop sends all records again', async () => {
    const { first, second, credentials } = await pairWithCash();
    await stopSync(first.context, await askPermission(first, credentials));
    const code = await startSync(first);
    await mustSync(first);
    expect(await second.sync()).toMatchObject({ code: 'failed', reason: 'copy_replaced' });
    expect(await checkCopy(second.context)).toBe('locked');
    await team.join(second, credentials, code);
    await mustSync(second, first);
    expect(await second.state()).toBe('active');
    expect(await readData(second)).toEqual(await readData(first));
  });
});
