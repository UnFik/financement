import { screen, waitFor } from '@testing-library/react-native';
import { press } from '@/test/startApp';
import { startPhone } from '@/test/syncStart';
import { setLimit, spendIn } from '@/test/sync/budgets';
import { mustSync, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const soon = { timeout: 8_000 };

async function twoPhones() {
  const { first, second } = await team.pair();
  for (const phone of [first, second]) phone.context.setNow('2026-12-21T10:00:00+07:00');
  const wallet = await first.addWallet('Tunai', 5_000_000);
  await setLimit(first, 'fun', 1_000_000);
  await mustSync(first, second);
  return { first, second, wallet };
}

it('ANG-2: shows one warning after a sync when only the sum passes the threshold', async () => {
  const { first, second, wallet } = await twoPhones();
  await spendIn(first, wallet, 'fun', 500_000);
  await spendIn(second, wallet, 'fun', 350_000);
  await mustSync(first);

  await startPhone(second);

  expect(await screen.findByText(/sudah 85%/, {}, soon)).toBeOnTheScreen();
  expect(screen.getAllByText(/sudah 85%/)).toHaveLength(1);
  await press('Tutup');
  await waitFor(() => expect(screen.queryByText(/sudah 85%/)).toBeNull());
});

it('ANG-2: does not repeat a warning that the other phone already showed', async () => {
  const { first, second, wallet } = await twoPhones();
  await spendIn(first, wallet, 'fun', 850_000);
  await mustSync(first);

  await startPhone(second);

  expect(await screen.findByRole('button', { name: /^Perlu ditindak/ }, soon)).toBeOnTheScreen();
  expect(screen.queryByText(/sudah 85%/)).toBeNull();
});
