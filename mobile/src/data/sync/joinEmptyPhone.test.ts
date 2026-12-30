import { randomUUID } from 'node:crypto';
import { saveLimit } from '@/data/budgets/limits';
import { signIn } from '@/data/server/accountRepository';
import { skipIntroduction } from '@/data/settings/introduction';
import { listWallets } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createPhone, mustSync, startSync, startTeam, type Phone } from '@/test/sync/phones';
import { checkPassword } from './listSteps';
import { getJoinQuestion } from './join';
import { checkJoinQr, makeJoinQr, openWithCode } from './openRecords';
import { approvePhone, readPhoneQr } from './phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const password = 'hujan sore di taman kota';

async function newAccount() {
  const first = await createPhone('HP A');
  await first.addWallet('Tunai', 100_000);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);
  return { first, credentials, code };
}

async function skippedPhone() {
  const phone = await createPhone('HP B');
  await skipIntroduction(phone.context, { id: randomUUID(), name: 'Tunai' });
  return phone;
}

const walletNames = async ({ context }: Phone) =>
  (await listWallets(context)).map(({ name }) => name).sort();

async function expectSilentJoin(first: Phone, second: Phone) {
  expect(await second.state()).toBe('active');
  expect(await getJoinQuestion(second.context)).toBeNull();
  await mustSync(second, first);
  expect(await walletNames(second)).toEqual(['Tunai']);
  expect(await walletNames(first)).toEqual(['Tunai']);
  expect(await second.unsent()).toBe(0);
}

it('SINK-7: does not ask an empty phone that uses the recovery code', async () => {
  const { first, credentials, code } = await newAccount();
  const second = await skippedPhone();
  await team.join(second, credentials, code);
  await mustSync(second);
  await expectSilentJoin(first, second);
});

it('SINK-7: does not ask an empty phone that uses the QR', async () => {
  const { first, credentials } = await newAccount();
  const second = await skippedPhone();
  await signIn(second.context, credentials);
  const qr = await makeJoinQr(second.context, second.name);
  if (qr === 'open') throw new Error('The records are open.');
  const read = await readPhoneQr(first.context, qr.text);
  if (read.code !== 'ok') throw new Error(read.code);
  const permission = await checkPassword(first.context, { password, purpose: 'add_phone' });
  await approvePhone(first.context, read.request, permission);
  expect(await checkJoinQr(second.context)).toBe('open');
  await mustSync(second);
  await expectSilentJoin(first, second);
});

it('SINK-7: does not ask after the app closed during the open', async () => {
  const { first, credentials, code } = await newAccount();
  const second = await skippedPhone();
  await signIn(second.context, credentials);
  await openWithCode(second.context, { text: code, phoneName: second.name });
  team.network.goOffline();
  await second.sync();
  expect(await getJoinQuestion(second.context)).toBeNull();
  expect(await walletNames(second)).toEqual(['Tunai']);
  team.network.goOnline();
  await mustSync(second);
  await expectSilentJoin(first, second);
});

it('SINK-7: asks a phone that has only an own wallet', async () => {
  const { first, credentials, code } = await newAccount();
  const second = await skippedPhone();
  await second.addWallet('Celengan', 0);
  await team.join(second, credentials, code);
  await mustSync(second, first);
  expect(await second.state()).toBe('join_question');
  expect(await getJoinQuestion(second.context)).toEqual({ onPhone: 0, inAccount: 0 });
  expect(await walletNames(second)).toEqual(['Celengan', 'Tunai']);
  expect(await walletNames(first)).toEqual(['Tunai']);
});

it('SINK-7: asks a phone that has only a limit', async () => {
  const { first, credentials, code } = await newAccount();
  const second = await skippedPhone();
  const category = await second.context.database.first<{ id: string }>(
    "SELECT id FROM categories WHERE type = 'expense' ORDER BY position LIMIT 1",
  );
  await saveLimit(second.context, {
    categoryId: category?.id ?? null,
    periodStart: parseLocalDate('2026-12-01'),
    amount: rupiah(100_000),
  });
  await team.join(second, credentials, code);
  await mustSync(second, first);
  expect(await second.state()).toBe('join_question');
  expect(await walletNames(first)).toEqual(['Tunai']);
});
