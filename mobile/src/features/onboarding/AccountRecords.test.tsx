import { getIntroduction } from '@/data/settings/introduction';
import { enterText } from '@/test/startApp';
import { heading, openSync, press, screen, soon, waitFor } from '@/test/syncPages';
import { testRouter } from 'expo-router/testing-library';
import { createPhone, startTeam, type Credentials, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

async function signInFromIntroduction(phone: Phone, { email, password }: Credentials) {
  await openSync(phone, '/');
  await press(/^Sudah punya akun\?/);
  await enterText('Email', email);
  await enterText('Kata sandi', password);
  await press('Masuk');
  await heading('Email sudah terbukti');
}

const expectPath = (path: string) => waitFor(() => expect(screen).toHavePathname(path), soon);

it('SINK-16, UMUM-2: the records of the account end the introduction', async () => {
  const { credentials, code } = await team.pair(async (first) => {
    const cash = await first.addWallet('Tunai', 100_000);
    await first.addWallet('Rekening Utama', 500_000);
    await first.spend(cash, 'Kopi Anggrek', 20_000);
  });
  const phone = await createPhone('HP C');
  await signInFromIntroduction(phone, credentials);
  await press('Lanjut ke sinkronisasi');
  await press(/^Ketik kode pemulihan/);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Catatanmu sudah terbuka');
  await press('Ke Beranda');
  await expectPath('/');
  await waitFor(() => screen.getByText('Kopi Anggrek'), soon);
  expect(await phone.names('wallets')).toEqual(['Rekening Utama', 'Tunai']);
  expect(testRouter.canGoBack()).toBe(false);
  await screen.unmount();
  await openSync(phone, '/');
  await heading('Beranda');
  expect(screen).toHavePathname('/');
});

it('UMUM-2: the introduction continues when the account has no records', async () => {
  const credentials = await team.signUp(await createPhone('HP A'));
  const phone = await createPhone('HP C');
  await signInFromIntroduction(phone, credentials);
  await press('Nanti saja');
  await expectPath('/onboarding');
  expect((await getIntroduction(phone.context)).isComplete).toBe(false);
  await press('Mulai');
  await press('Lanjut');
  await enterText('Nama dompet', 'Uang harian');
  await press('Mulai mencatat');
  await expectPath('/');
  expect(await phone.names('wallets')).toEqual(['Uang harian']);
});

it('UMUM-2: "Lewati" also works after a sign-in without records', async () => {
  const credentials = await team.signUp(await createPhone('HP A'));
  const phone = await createPhone('HP C');
  await signInFromIntroduction(phone, credentials);
  await press('Nanti saja');
  await expectPath('/onboarding');
  await press('Lewati');
  await expectPath('/');
  await screen.unmount();
  await openSync(phone, '/');
  await heading('Beranda');
});
