import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import { pairWithWallet, walletOf } from '@/test/sync/changesOnServer';
import { checkPassword } from './listSteps';
import { listPhones } from './phones';
import { saveNewCode, prepareNewCode } from './newCode';

const mockApp = { format: 2 };

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('@/data/crypto/header', () => {
  const header = jest.requireActual<Record<string, unknown>>('@/data/crypto/header');
  return Object.defineProperty({ ...header }, 'FORMAT', { get: () => mockApp.format });
});

jest.mock('@/data/crypto/content', () => {
  const content =
    jest.requireActual<typeof import('@/data/crypto/content')>('@/data/crypto/content');
  const isNewer = () => mockApp.format === 3;
  return {
    ...content,
    formatOf: (type: Parameters<typeof content.formatOf>[0]) =>
      isNewer() ? 3 : content.formatOf(type),
    hasFormat: (...[value, format]: Parameters<typeof content.hasFormat>) =>
      format === 3 ? isNewer() : content.hasFormat(value, format),
  };
});

const team = startTeam();
const NEWER = 3;

async function withNewApp<Result>(task: () => Promise<Result>): Promise<Result> {
  mockApp.format = NEWER;
  try {
    return await task();
  } finally {
    mockApp.format = 2;
  }
}

const newerProblems = async (phone: Phone) =>
  (await phone.problems()).filter(({ kind }) => kind === 'newer');

async function meetNewerChange() {
  const phones = await pairWithWallet(team);
  const { first, second } = phones;
  await withNewApp(async () => {
    await second.spend(await walletOf(second), 'Bensin', 30_000);
    await mustSync(second);
  });
  const wallet = await walletOf(first);
  await first.spend(wallet, 'Roti', 5_000);
  await first.spend(wallet, 'Teh', 4_000);
  return { ...phones, wallet };
}

it('SINK-8, CAT-9: a change of a newer app stops the sync and changes no record', async () => {
  const { first, second, wallet } = await meetNewerChange();
  const data = await readData(first);

  for (let count = 0; count < 2; count += 1) {
    expect(await first.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
    expect(await first.state()).toBe('update_needed');
    expect(await readData(first)).toEqual(data);
    expect(await first.unsent()).toBe(2);
    expect(await newerProblems(first)).toHaveLength(1);
  }
  await first.spend(wallet, 'Gula merah', 3_000);
  expect(await first.names()).toEqual(['Gula', 'Gula merah', 'Roti', 'Teh']);
  expect(await first.unsent()).toBe(3);
  await withNewApp(() => mustSync(second));
  expect(await second.names()).toEqual(['Bensin', 'Gula']);
});

it('SINK-8: after the update the phone gets the change and sends its own changes one time', async () => {
  const { first, second } = await meetNewerChange();
  await first.sync();
  const start = team.network.sent.length;
  await withNewApp(async () => {
    await mustSync(first, second, first);
  });

  expect(await first.names()).toEqual(['Bensin', 'Gula', 'Roti', 'Teh']);
  expect(await readData(second)).toEqual(await readData(first));
  expect(await first.state()).toBe('active');
  expect(await first.problems()).toEqual([]);
  expect(await first.unsent()).toBe(0);
  const sends = team.network.sent
    .slice(start)
    .filter(({ route }) => route === 'POST /v1/copy/changes');
  expect(sends).toHaveLength(1);
});

it('SINK-8: a list entry of a newer app stops the sync until the update', async () => {
  const { first, second, credentials } = await pairWithWallet(team);
  await first.spend(await walletOf(first), 'Roti', 5_000);
  const { context } = second;
  const permission = await checkPassword(context, {
    password: credentials.password,
    purpose: 'new_keys',
  });
  const { code, asked } = await prepareNewCode(context);
  const typed = asked.map((group) => code.split(' ')[group] ?? '');
  await saveNewCode(context, { answer: { asked, typed }, permission });

  team.network.on('GET /v1/copy/keys', async (_, pass) => {
    const { status, text } = await pass();
    const answer = JSON.parse(text) as { list: { entry: string }[] };
    const list = answer.list.map((signed, index) => {
      if (index < answer.list.length - 1) return signed;
      const entry = Buffer.from(signed.entry, 'base64');
      entry.writeUInt16BE(NEWER, 4);
      return { ...signed, entry: entry.toString('base64') };
    });
    return { status, text: JSON.stringify({ ...answer, list }) };
  });
  expect(await first.sync()).toMatchObject({ code: 'failed', reason: 'update_needed' });
  expect(await first.state()).toBe('update_needed');
  expect(await first.names()).toEqual(['Gula', 'Roti']);
  expect(await first.unsent()).toBe(1);

  await mustSync(first, second);
  expect(await first.state()).toBe('active');
  expect(await second.names()).toEqual(['Gula', 'Roti']);
  expect(await listPhones(first.context)).toHaveLength(2);
});
