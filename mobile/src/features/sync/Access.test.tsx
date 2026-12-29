import { heading, openSync, screen, waitFor } from '@/test/syncPages';
import { testRouter } from 'expo-router/testing-library';
import { deleteRecord } from '@/data/records/trash';
import { checkAccount, signIn } from '@/data/server/accountRepository';
import { findRowsThatCannotWrap } from '@/test/rowWrap';
import { findAccessProblems } from '@/test/screenAccess';
import { createPhone, idOf, mustSync, startTeam } from '@/test/sync/phones';
import { phonesWithRecord } from '@/test/sync/questions';
import { expectPath } from '@/test/startApp';
import { resetWindow, setWindow } from '@/test/setWindow';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

afterEach(resetWindow);

async function problemsOf(pages: readonly string[]) {
  const problems: Record<string, string[]> = {};
  for (const page of pages) {
    await testRouter.push(page as never);
    await expectPath(new RegExp(`^${page}$`));
    await waitFor(() => expect(screen.queryAllByRole('header').length).toBeGreaterThan(0));
    const found = [...findAccessProblems(), ...findRowsThatCannotWrap()];
    if (found.length > 0) problems[page] = found;
    await testRouter.back();
  }
  return problems;
}

it.each([1, 2])(
  'AKSES-1, AKSES-3, AKSES-5: the pages of an active sync, text size %i',
  async (fontScale) => {
    const { first, second, third, wallet, id } = await phonesWithRecord(team, 'Kopi', 20_000, 3);
    const fuel = await first.spend(wallet, 'Bensin', 40_000);
    await mustSync(first, second, third);
    await first.change(id, 25_000);
    await second.change(id, 30_000);
    await third.change(id, 35_000);
    await first.change(fuel, 50_000);
    await deleteRecord(second.context, fuel);
    await mustSync(second, first, third, first);
    await checkAccount(first.context);
    await setWindow({ width: 360, height: 640, fontScale });
    await openSync(first, '/');
    await screen.findByRole('button', { name: /^Saldo pribadi/ });
    const other = await idOf(second);
    expect(
      await problemsOf([
        '/account/sync',
        `/account/sync/questions/record/${id}`,
        `/account/sync/questions/record/${fuel}`,
        '/account/sync/questions/record/none',
        '/account/sync/phones',
        `/account/sync/phones/${other}/remove`,
        '/account/sync/code',
        '/account/sync/phones/connect',
        '/account/sync/sign-out',
        '/account/sync/stop',
        '/records',
        '/wallets',
        '/settings',
        '/account',
      ]),
    ).toEqual({});
  },
);

it.each([1, 2])(
  'AKSES-1, AKSES-5: the pages of the start and of a locked phone, text size %i',
  async (fontScale) => {
    const { credentials } = await team.pair();
    const locked = await createPhone('HP D');
    await signIn(locked.context, credentials);
    await setWindow({ width: 360, height: 640, fontScale });
    await openSync(locked);
    await heading('Catatanmu masih terkunci');
    expect(
      await problemsOf([
        '/account/sync/open',
        '/account/sync/open/code',
        '/account/sync/open/lost',
        '/account/sync/open/qr',
      ]),
    ).toEqual({});
    await screen.unmount();
    const start = await createPhone('HP E');
    await team.signUp(start);
    await checkAccount(start.context);
    await openSync(start);
    expect(await problemsOf(['/account/sync', '/account/sync/start'])).toEqual({});
  },
);
