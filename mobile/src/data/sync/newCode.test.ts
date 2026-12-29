import { signIn } from '@/data/server/accountRepository';
import { pairWithWallet, expectEqual, walletOf } from '@/test/sync/changesOnServer';
import { lostAnswer, noConnection } from '@/test/sync/network';
import {
  createPhone,
  idOf,
  mustSync,
  replaceCode,
  startTeam,
  typedGroups,
  type Phone,
} from '@/test/sync/phones';
import { checkPassword } from './listSteps';
import { cancelNewCode, findValidCode, prepareNewCode, saveNewCode } from './newCode';
import { openWithCode } from './openRecords';
import { listPhones } from './phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const password = 'hujan sore di taman kota';
const step = { password, purpose: 'new_keys' } as const;

const notices = async ({ context }: Phone) =>
  (await context.database.all<{ kind: string }>('SELECT kind FROM sync_notices ORDER BY kind')).map(
    ({ kind }) => kind,
  );

async function prepare({ context }: Phone, phoneId?: string) {
  const permission = await checkPassword(context, { ...step, phoneId });
  const { code, asked } = await prepareNewCode(context);
  return {
    code,
    asked,
    step: { answer: { asked, typed: typedGroups(code, asked) }, permission, removedPhone: phoneId },
  };
}

it('SINK-16: removes a phone, gives a new code and tells the other phones', async () => {
  const { first, second, credentials, code } = await pairWithWallet(team);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, first, second);
  await first.context.database.run('DELETE FROM sync_notices');
  await second.context.database.run('DELETE FROM sync_notices');
  await third.spend(await walletOf(third), 'Teh', 4_000);
  const removed = await idOf(third);
  const newCode = await replaceCode(first, removed);
  const kept = await third.names();
  expect(await third.sync()).toMatchObject({ code: 'failed', reason: 'phone_removed' });
  expect(await third.names()).toEqual(kept);
  expect(await third.state()).toBeNull();
  await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first, second);
  await expectEqual(first, second);
  expect(await notices(first)).toEqual([]);
  expect(await notices(second)).toEqual(['code_replaced', 'phone_removed']);
  expect((await listPhones(second.context)).map(({ name }) => name).sort()).toEqual([
    'HP A',
    'HP B',
  ]);
  const fourth = await createPhone('HP D');
  await signIn(fourth.context, credentials);
  await expect(openWithCode(fourth.context, { text: code, phoneName: 'HP D' })).rejects.toThrow();
  await openWithCode(fourth.context, { text: newCode, phoneName: 'HP D' });
  await mustSync(fourth, first);
  await expectEqual(first, fourth);
});

it('SINK-16: keeps the old code after a cancel, a wrong password or wrong groups', async () => {
  const { first, second } = await pairWithWallet(team);
  const { length } = await first.context.database.all('SELECT 1 FROM sync_list');
  const wrong = { ...step, password: 'kata yang salah sekali' };
  await expect(checkPassword(first.context, wrong)).rejects.toThrow('password_wrong');
  const { step: ready, asked, code } = await prepare(first);
  const answer = { asked, typed: ['0000', '0000'] };
  await expect(saveNewCode(first.context, { ...ready, answer })).rejects.toThrow('groups_wrong');
  expect((await prepareNewCode(first.context)).code).not.toBe('');
  await cancelNewCode(first.context);
  await expect(saveNewCode(first.context, ready)).rejects.toThrow('code_missing');
  expect((await prepareNewCode(first.context)).code).not.toBe(code);
  await mustSync(first, second);
  expect(await first.count('sync_list')).toBe(length);
  expect(await notices(second)).toEqual([]);
});

it('SINK-16: does a sync first when the other phone sent a change in the meantime', async () => {
  const { first, second } = await pairWithWallet(team);
  const { step: ready } = await prepare(first);
  await second.spend(await walletOf(second), 'Kopi', 20_000);
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    await mustSync(second);
    return pass();
  });
  await saveNewCode(first.context, ready);
  await mustSync(first, second);
  expect(await first.names()).toEqual(['Gula', 'Kopi']);
  await expectEqual(first, second);
});

it('SINK-16: knows that the new code is valid after a lost answer', async () => {
  const { first, second } = await pairWithWallet(team);
  const { step: ready } = await prepare(first);
  team.network.on('POST /v1/copy/keys', lostAnswer);
  await saveNewCode(first.context, ready);
  expect(await findValidCode(first.context)).toBe('no_question');
  await mustSync(first, second);
  await expectEqual(first, second);
});

it.each([
  ['new_code', lostAnswer],
  ['old_code', noConnection],
] as const)('SINK-16: tells later that the %s is valid', async (valid, rule) => {
  const { first, second } = await pairWithWallet(team);
  const { step: ready } = await prepare(first);
  team.network.on('POST /v1/copy/keys', async (sent, pass) => {
    team.network.on('GET /v1/copy/keys', noConnection);
    return rule(sent, pass);
  });
  await expect(saveNewCode(first.context, ready)).rejects.toThrow('no_connection');
  expect(await findValidCode(first.context)).toBe(valid);
  expect(await findValidCode(first.context)).toBe('no_question');
  await mustSync(first, second);
  await expectEqual(first, second);
});

it('SINK-16: accepts one code when two phones make a new code at the same time', async () => {
  const { first, second, credentials } = await pairWithWallet(team);
  const one = await prepare(first);
  const two = await prepare(second);
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    await saveNewCode(second.context, two.step);
    return pass();
  });
  await expect(saveNewCode(first.context, one.step)).rejects.toThrow('list_changed');
  await mustSync(first, second);
  const third = await createPhone('HP C');
  await signIn(third.context, credentials);
  await expect(openWithCode(third.context, { text: one.code, phoneName: 'C' })).rejects.toThrow();
  await openWithCode(third.context, { text: two.code, phoneName: 'HP C' });
  await mustSync(third, first, second);
  await expectEqual(first, second, third);
});
