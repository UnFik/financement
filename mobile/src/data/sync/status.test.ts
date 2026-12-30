import { signIn } from '@/data/server/accountRepository';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { onServer, pairWithWallet, walletOf } from '@/test/sync/changesOnServer';
import {
  createPhone,
  idOf,
  mustSync,
  replaceCode,
  startSync,
  startTeam,
  type Phone,
} from '@/test/sync/phones';
import { keepAndSignOut } from './signOut';
import { closeNotices, getSyncStatus } from './status';
import { syncNow } from './syncNow';
import { startSyncSchedule, type SyncActivity } from './syncSchedule';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const statusOf = ({ context }: Phone) => getSyncStatus(context);
const nothing = {
  lastSyncAt: null,
  unsentCount: 0,
  isWarningUnsent: false,
  questions: [],
  budgetQuestions: [],
  billQuestions: [],
  problems: [],
  notices: [],
};

it('a phone without an account has no state of the sync', async () => {
  const phone = await createPhone('HP A');
  await phone.spend(await phone.addWallet('Tunai', 100_000), 'Kopi', 20_000);
  expect(await statusOf(phone)).toEqual({ ...nothing, state: 'not_started' });
  await team.signUp(phone);
  expect(await statusOf(phone)).toEqual({ ...nothing, state: 'not_started' });
});

it('SINK-8: before the first sync there is no time, and after it the new time and no change', async () => {
  const phone = await createPhone('HP A');
  await phone.addWallet('Tunai', 100_000);
  await team.signUp(phone);
  await startSync(phone);
  expect(await statusOf(phone)).toMatchObject({ state: 'active', lastSyncAt: null });
  expect((await statusOf(phone)).unsentCount).toBeGreaterThan(0);
  await mustSync(phone);
  const { lastSyncAt, ...status } = await statusOf(phone);
  expect({ ...status, lastSyncAt: null }).toEqual({ ...nothing, state: 'active' });
  expect(phone.context.now() - (lastSyncAt ?? 0)).toBeLessThan(1_000);
});

it('SINK-4, SINK-8: a server that does not answer keeps the time and the changes, and gets them later', async () => {
  const { first } = await pairWithWallet(team);
  const { lastSyncAt } = await statusOf(first);
  const wallet = await walletOf(first);
  const kopi = await first.spend(wallet, 'Kopi', 20_000);
  await first.change(kopi, 25_000);
  await first.spend(wallet, 'Roti', 5_000);
  first.context.setNow('2026-12-21T03:00:00Z');
  await team.server.pause();
  const seen: SyncActivity[] = [];
  const schedule = startSyncSchedule({
    sync: () => syncNow(first.context),
    onChange: (activity) => seen.push(activity),
    onSynced: () => {},
    signals: {
      isOnline: () => Promise.resolve(true),
      isInFront: () => false,
      onOnlineChange: () => () => {},
      onFrontChange: () => () => {},
    },
  });
  try {
    await schedule.syncNow();
    expect(seen.map(({ trouble }) => trouble)).toEqual([null, 'server_not_reached']);
    expect(await statusOf(first)).toMatchObject({ state: 'active', lastSyncAt, unsentCount: 2 });
    await team.server.restart();
    expect(await schedule.syncNow()).toEqual({ code: 'done' });
    expect(schedule.getActivity()).toEqual({ isRunning: false, trouble: null, reason: null });
    const status = await statusOf(first);
    expect(status.unsentCount).toBe(0);
    expect(first.context.now() - (status.lastSyncAt ?? 0)).toBeLessThan(1_000);
  } finally {
    schedule.stop();
  }
});

it('SINK-6: tells which item has a question', async () => {
  const { first, second } = await pairWithWallet(team);
  const id = await first.spend(await walletOf(first), 'Bensin', 30_000);
  await mustSync(first, second);
  await first.change(id, 40_000);
  await second.change(id, 50_000);
  await mustSync(first, second, first);
  for (const phone of [first, second]) {
    expect((await statusOf(phone)).questions).toEqual([{ type: 'record', id }]);
  }
});

it('SINK-20: a damaged change is one problem with the name of the phone', async () => {
  const { first, second } = await pairWithWallet(team);
  const id = await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first);
  const { place } = await onServer(first, id);
  await team.server.change(
    `UPDATE changes SET box = zeroblob(length(box)) WHERE place = ${place} AND account_id =
       (SELECT account_id FROM changes ORDER BY rowid DESC LIMIT 1)`,
  );
  await second.sync();
  const { problems, state } = await statusOf(second);
  expect(state).toBe('active');
  expect(problems).toEqual([{ kind: 'damaged', phoneName: 'HP A', count: 1, item: null }]);
  expect(JSON.stringify(problems)).not.toContain('Kopi');
});

it('tells about phones, a new code and an activated wallet until the user closes it', async () => {
  const { first, second, credentials, code } = await pairWithWallet(team);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, first, second);
  const kinds = async () =>
    (await statusOf(second)).notices.map(({ kind, name }) => [kind, name]).sort();
  expect(await kinds()).toEqual([['phone_added', 'HP C']]);

  await replaceCode(first, await idOf(third));
  const wallet = await first.addWallet('Amplop', 0);
  await mustSync(first, second);
  await archiveWallet(second.context, wallet);
  await first.receive(wallet, 'Hadiah', 5_000);
  await mustSync(first, second);
  expect(await kinds()).toEqual([
    ['code_replaced', null],
    ['phone_added', 'HP C'],
    ['phone_removed', 'HP C'],
    ['wallet_activated', 'Amplop'],
  ]);
  const { notices } = await statusOf(second);
  await closeNotices(
    second.context,
    notices.slice(1).map(({ id }) => id),
  );
  expect((await statusOf(second)).notices).toEqual(notices.slice(0, 1));

  await third.sync();
  expect(await statusOf(third)).toEqual({ ...nothing, state: 'phone_removed' });
});

it('SINK-9: a sign-out keeps the number of changes, and a sign-in makes the sync active', async () => {
  const { first, credentials } = await pairWithWallet(team);
  await first.spend(await walletOf(first), 'Roti', 5_000);
  await keepAndSignOut(first.context);
  expect(await statusOf(first)).toMatchObject({ state: 'signed_out', unsentCount: 1 });
  await signIn(first.context, credentials);
  expect(await statusOf(first)).toMatchObject({ state: 'active', unsentCount: 1 });
});

it('shows "sign in again" when the server ended the session, and "active" after the sign-in', async () => {
  const { first, credentials } = await pairWithWallet(team);
  await first.context.database.write((sql) =>
    sql.run("UPDATE account SET session = 'a-session-that-is-not-there'"),
  );
  await first.sync();
  expect(await statusOf(first)).toMatchObject({ state: 'sign_in_again' });
  await signIn(first.context, credentials);
  expect(await statusOf(first)).toMatchObject({ state: 'active' });

  await signIn(first.context, await team.signUp(await createPhone('HP D')));
  expect(await statusOf(first)).toMatchObject({ state: 'not_started', unsentCount: 0 });
});
