import { act } from '@testing-library/react-native';
import { router, type Href } from 'expo-router';
import { screen } from 'expo-router/testing-library';
import { PASSWORD, PERMISSION, refusal, RESET_TOKEN } from '@/data/server/testServer';
import { startSignedIn, startWithoutAccount } from '@/test/accountStart';
import { findRowsThatCannotWrap } from '@/test/rowWrap';
import { findAccessProblems } from '@/test/screenAccess';
import { choose, enterText, press } from '@/test/startApp';

const problems = () => [...findAccessProblems(), ...findRowsThatCannotWrap()];
const heading = (name: string) => screen.findByRole('header', { name });

async function findProblems(pages: readonly (readonly [Href, string])[]) {
  const found: Record<string, string[]> = {};
  for (const [page, title] of pages) {
    await act(async () => router.navigate(page));
    expect(await screen.findAllByRole('header', { name: title })).not.toEqual([]);
    if (problems().length > 0) found[String(page)] = problems();
  }
  return found;
}

afterEach(() => jest.restoreAllMocks());

it('AKSES-1, AKSES-5: the account pages of a phone without an account', async () => {
  const { server } = await startWithoutAccount('/');
  server.set('POST /v1/password-resets/check', { status: 204 });
  expect(
    await findProblems([
      ['/account/new', 'Catatan ikut ke HP lain'],
      ['/account/sign-in', 'Selamat datang lagi'],
      ['/account/forgot-password', 'Lupa kata sandi?'],
      [`/password-reset#${RESET_TOKEN}`, 'Buat kata sandi baru'],
      ['/password-reset#wrong', 'Tautan tidak berlaku lagi'],
    ]),
  ).toEqual({});
});

it('AKSES-1, AKSES-5: the account pages of a phone with an account', async () => {
  await startSignedIn('/');
  expect(
    await findProblems([
      ['/account', 'Buka tautan di emailmu'],
      ['/account/security', 'Keamanan'],
      ['/account/data', 'Tentang data'],
      ['/account/sync', 'Buka tautan di emailmu'],
      ['/account/later/lock', 'Belum tersedia'],
    ]),
  ).toEqual({});
});

it('AKSES-1, AKSES-5: each step of the deletion', async () => {
  const { server } = await startSignedIn('/account/delete');
  server.set('POST /v1/password-checks', { status: 201, body: { permission: PERMISSION } });
  server.set('DELETE /v1/account', refusal(503, 'server_busy'));
  await heading('Hapus akun dan data?');
  expect(problems()).toEqual([]);
  await press('Lanjut');
  await choose(/^Hapus juga/);
  expect(problems()).toEqual([]);
  await press('Lanjut');
  await enterText('Kata sandi akun', PASSWORD);
  expect(problems()).toEqual([]);
  await press('Lanjut');
  await heading('Konfirmasi ulang');
  expect(problems()).toEqual([]);
  await press('Ya, hapus akun');
  await heading('Belum ada yang dihapus');
  expect(problems()).toEqual([]);
});
