import { screen, testRouter } from 'expo-router/testing-library';
import { countRecords } from '@/data/server/accountRepository';
import {
  accountAnswer,
  createTestServer,
  EMAIL,
  PASSWORD,
  refusal,
  sessionAnswer,
  type TestReply,
} from '@/data/server/testServer';
import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';
import { createPhone, startWithoutAccount, watchAppState } from '@/test/accountStart';

const wrong = refusal(403, 'sign_in_refused');
const limited = refusal(429, 'too_many_passwords', 900);

async function start(reply: TestReply | TestReply[]) {
  const phone = await startWithoutAccount('/');
  await press('Pengaturan');
  phone.server.set('POST /v1/sessions', reply);
  phone.server.set('GET /v1/account', { status: 200, body: accountAnswer(true) });
  await press(/^Belum ada akun/);
  await expectPath(/^\/account\/sign-in$/);
  return phone;
}

async function send(email = EMAIL, password = PASSWORD) {
  await enterText('Email', email);
  await enterText('Kata sandi', password);
  await press('Masuk');
}

describe('page "Masuk"', () => {
  afterEach(() => jest.restoreAllMocks());

  it('SINK-11: signs in from "Pengaturan" and shows the email there', async () => {
    const { context } = await start(sessionAnswer(true));
    await send();
    await expectPath(/^\/account$/);
    expect(await screen.findByRole('header', { name: 'Email sudah terbukti' })).toBeOnTheScreen();
    await press('Kembali');
    await expectPath(/^\/settings$/);
    expect(await screen.findByRole('button', { name: new RegExp(`^${EMAIL}`) })).toBeOnTheScreen();
    expect(await countRecords(context)).toBe(1);
  });

  it('SINK-11: a wrong password and an unknown email have the same text and keep the email', async () => {
    await start(wrong);
    for (const email of [EMAIL, 'budi@example.com']) {
      await send(email, 'kata sandi yang salah');
      expect(await screen.findByText('Email atau kata sandi salah')).toBeOnTheScreen();
      expect(await screen.findByLabelText('Email')).toHaveDisplayValue(email);
    }
  });

  it('SINK-11: tells about the internet and not about a wrong password', async () => {
    const { context } = await start('no_connection');
    await send();
    expect(
      await screen.findByRole('alert', { name: /^Langkah ini perlu internet/ }),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Email atau kata sandi salah')).toBeNull();
    expect(await countRecords(context)).toBe(1);
  });

  it('asks for the password before it sends', async () => {
    const { server } = await start(wrong);
    await send(EMAIL, '');
    expect(await screen.findByText('Kata sandi belum diisi')).toBeOnTheScreen();
    expect(server.requests).toEqual([]);
  });

  it('UMUM-7: opens from the introduction, and back goes to the introduction', async () => {
    await startApp(await createTestData());
    await press('Sudah punya akun? Masuk');
    await expectPath(/^\/account\/sign-in$/);
    await press('Kembali');
    await expectPath(/^\/onboarding$/);
  });

  it('UMUM-3: a signed-in user sees no warning about data in the introduction', async () => {
    const context = await createTestData();
    await startApp(context);

    createTestServer({
      'POST /v1/sessions': sessionAnswer(true),
      'GET /v1/account': { status: 200, body: accountAnswer(true) },
    });
    await press('Sudah punya akun? Masuk');
    await send();
    await press('Nanti saja');
    await expectPath(/^\/onboarding$/);
    await press('Mulai');
    expect(await screen.findByText('Datamu disimpan di HP ini')).toBeOnTheScreen();
    expect(screen.queryByText(/^Tanpa akun/)).toBeNull();
  });
});

describe('wait after wrong passwords', () => {
  afterEach(() => jest.restoreAllMocks());

  it('AMAN-4, AMAN-5: shows the time that is left, and the user can sign in after it', async () => {
    const appState = watchAppState();
    const { context } = await start([wrong, limited, sessionAnswer(true)]);
    await send(EMAIL, 'kata sandi yang salah');
    await screen.findByText('Email atau kata sandi salah');
    await press('Masuk');
    expect(await screen.findByRole('header', { name: 'Tunggu 15 menit, ya' })).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Terlalu banyak percobaan. Coba lagi pukul 09.15.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Kamu tetap bisa mencatat di HP ini tanpa masuk. Catatan yang sudah ada tidak berubah.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Kami tidak pernah meminta PIN, OTP, atau kata sandi bankmu.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeDisabled();

    context.setNow('2026-12-21T09:09:30+07:00');
    await appState.open();
    expect(await screen.findByRole('header', { name: 'Tunggu 6 menit, ya' })).toBeOnTheScreen();
    context.setNow('2026-12-21T09:15:01+07:00');
    await appState.open();
    await send();
    await expectPath(/^\/account$/);
  });

  it('AMAN-4: an unknown email gets the same page', async () => {
    await start(limited);
    await send('budi@example.com');
    expect(await screen.findByLabelText(/^Terlalu banyak percobaan/)).toBeOnTheScreen();
  });

  it('AMAN-4: the user goes back and saves a record during the wait', async () => {
    const { context } = await start(limited);
    await send();
    await screen.findByLabelText(/^Terlalu banyak percobaan/);
    await press('Kembali');
    await expectPath(/^\/settings$/);
    await press('Kembali');
    await expectPath(/^\/$/);
    await press('Catat transaksi');
    await pressKeys('2', '0', '000');
    await enterText('Nama', 'Makan');
    await press('Kategori, Pilih kategori');
    await choose(/^Makan & Minum/);
    await press('Simpan');
    await expectPath(/\/saved$/);
    const [cash] = await listWallets(context);
    expect(cash?.balance).toEqual(rupiah(60_000));
  });
});

it('SINK-1: a phone without an account sends no request', async () => {
  const server = createTestServer();
  await startApp(await createPhone(), '/');
  await screen.findByRole('button', { name: /^Saldo pribadi/ });
  await testRouter.push('/records');
  await testRouter.push('/settings');
  await screen.findByRole('button', { name: /^Belum ada akun/ });
  expect(server.requests).toEqual([]);
  jest.restoreAllMocks();
});
