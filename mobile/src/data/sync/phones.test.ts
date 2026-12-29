import { signIn } from '@/data/server/accountRepository';
import { expectEqual, pairWithWallet, walletOf } from '@/test/sync/changesOnServer';
import { lostAnswer } from '@/test/sync/network';
import { createPhone, idOf, mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { checkPassword } from './listSteps';
import { checkJoinQr, makeJoinQr } from './openRecords';
import { approvePhone, listPhones, readPhoneQr } from './phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const password = 'hujan sore di taman kota';

async function readQr({ context }: Phone, text: string) {
  const read = await readPhoneQr(context, text);
  if (read.code !== 'ok') throw new Error(read.code);
  return read.request;
}

const permit = ({ context }: Phone) => checkPassword(context, { password, purpose: 'add_phone' });

async function showQr({ context, name }: Phone) {
  const qr = await makeJoinQr(context, name);
  if (qr === 'open') throw new Error('The records are open.');
  return qr.text;
}

async function prepareThird() {
  const { first, second, credentials } = await pairWithWallet(team);
  const third = await createPhone('HP C');
  await signIn(third.context, credentials);
  return { first, second, third, text: await showQr(third) };
}

it.each([
  ['a normal answer', null],
  ['a lost answer', lostAnswer],
])('SINK-13: opens the records with a QR after %s', async (_, rule) => {
  const { first, second, third, text } = await prepareThird();
  expect(await checkJoinQr(third.context)).toBe('waiting');
  await second.spend(await walletOf(second), 'Kopi', 20_000);
  await mustSync(second);
  const request = await readQr(first, text);
  const permission = await permit(first);
  if (rule) team.network.on('POST /v1/copy/keys', rule);
  await approvePhone(first.context, request, permission);
  expect(await checkJoinQr(third.context)).toBe('open');
  await mustSync(third, first, second);
  await expectEqual(first, second, third);
  const phones = await listPhones(second.context);
  expect(phones.map(({ name, isThisPhone }) => [name, isThisPhone])).toEqual(
    expect.arrayContaining([
      ['HP A', false],
      ['HP B', true],
      ['HP C', false],
    ]),
  );
  const added = await second.context.database.all(
    "SELECT subject_id FROM sync_notices WHERE kind = 'phone_added'",
  );
  expect(added).toEqual([{ subject_id: await idOf(third) }]);
});

it('SINK-13: adds the phone when the other phone sends a change in the meantime', async () => {
  const { first, second, third, text } = await prepareThird();
  await second.spend(await walletOf(second), 'Kopi', 20_000);
  const request = await readQr(first, text);
  const permission = await permit(first);
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    await mustSync(second);
    return pass();
  });
  await approvePhone(first.context, request, permission);
  expect(await checkJoinQr(third.context)).toBe('open');
  await mustSync(third, first, second);
  await expectEqual(first, second, third);
});

it('SINK-13: does not add a phone without a permission or with a QR that is not ours', async () => {
  const { first, third, text } = await prepareThird();
  const request = await readQr(first, text);
  const refused = approvePhone(first.context, request, 'A'.repeat(43));
  await expect(refused).rejects.toThrow('permission_refused');
  expect(await checkJoinQr(third.context)).toBe('waiting');
  expect(await listPhones(first.context)).toHaveLength(2);
  expect(await readPhoneQr(first.context, 'https://example.com')).toEqual({ code: 'qr_unknown' });
  const { first: stranger } = await pairWithWallet(team);
  expect((await readPhoneQr(stranger.context, text)).code).toBe('account_other');
});
