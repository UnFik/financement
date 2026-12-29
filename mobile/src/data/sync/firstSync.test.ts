import { createPhone, mustSync, startSync, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

let mockCount = 0;

jest.mock('@/test/nodeDriver', () => {
  const actual = jest.requireActual<typeof import('@/test/nodeDriver')>('@/test/nodeDriver');
  return {
    ...actual,
    createNodeDriver: (...args: Parameters<typeof actual.createNodeDriver>) => {
      const driver = actual.createNodeDriver(...args);
      const counted =
        <Input extends unknown[], Result>(work: (...input: Input) => Result) =>
        (...input: Input) => {
          mockCount += 1;
          return work(...input);
        };
      return {
        ...driver,
        run: counted(driver.run),
        first: counted(driver.first),
        all: counted(driver.all),
      };
    },
  };
});

const RECORDS = 250;
const MOST_FOR_EACH_RECORD = 6;

const team = startTeam();

it('the first sync uses few database commands for each record', async () => {
  const phone = await createPhone('HP A');
  const wallet = await phone.addWallet('Tunai', 1_000_000);
  for (let index = 1; index <= RECORDS; index += 1) {
    await phone.spend(wallet, `Kopi ${index}`, 1_000 + index);
  }
  await team.signUp(phone);
  mockCount = 0;
  await startSync(phone);
  await mustSync(phone);
  expect(await phone.unsent()).toBe(0);
  expect(mockCount).toBeGreaterThan(RECORDS);
  expect(mockCount / RECORDS).toBeLessThan(MOST_FOR_EACH_RECORD);
}, 60_000);
