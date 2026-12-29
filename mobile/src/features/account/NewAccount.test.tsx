import { within } from '@testing-library/react-native';
import { screen, testRouter } from 'expo-router/testing-library';
import { countRecords } from '@/data/server/accountRepository';
import {
  accountAnswer,
  EMAIL,
  PASSWORD,
  refusal,
  sessionAnswer,
  type TestReply,
} from '@/data/server/testServer';
import { pressTogether } from '@/test/pressTogether';
import { enterText, expectPath, press } from '@/test/startApp';
import { startWithoutAccount } from '@/test/accountStart';

const input = (label: string) => screen.findByLabelText(label);

async function fill(email = EMAIL, password = PASSWORD) {
  await enterText('Email', email);
  await enterText('Kata sandi', password);
}

async function start(reply: TestReply) {
  const phone = await startWithoutAccount('/settings');
  phone.server.set('POST /v1/accounts', reply);
  phone.server.set('GET /v1/account', { status: 200, body: accountAnswer() });
  await testRouter.push('/account/new');
  return phone;
}

describe('page "Buat akun"', () => {
  afterEach(() => jest.restoreAllMocks());

  it('SINK-1: tells what the account is for, and promises no shared wallets', async () => {
    await start(sessionAnswer());
    expect(
      await screen.findByText('Akun diperlukan untuk sinkronisasi dan cadangan.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/dompet bersama/i)).toBeNull();
  });

  it('SINK-11: makes an account, keeps the records and shows the email on "Pengaturan"', async () => {
    const { context, server } = await start(sessionAnswer());
    await fill(` ${EMAIL} `);
    await press('Buat akun');
    await expectPath(/^\/account$/);
    expect(await screen.findByRole('header', { name: 'Buka tautan di emailmu' })).toBeOnTheScreen();
    expect(server.sent('POST /v1/accounts')).toEqual([
      expect.objectContaining({ body: { email: EMAIL, password: PASSWORD } }),
    ]);
    await press('Nanti saja');
    await expectPath(/^\/settings$/);
    expect(
      await screen.findByRole('button', { name: `${EMAIL}, Sinkronisasi belum aktif` }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Sinkronisasi aktif/)).toBeNull();
    expect(await countRecords(context)).toBe(1);
  });

  it('SINK-11: two fast taps make one account', async () => {
    const { server } = await start(sessionAnswer());
    await fill();
    await pressTogether('Buat akun', 'Buat akun');
    await expectPath(/^\/account$/);
    expect(server.sent('POST /v1/accounts')).toHaveLength(1);
  });

  it.each([
    ['sari@', PASSWORD, 'Email: Email belum benar'],
    [EMAIL, 'kopi hujan pagi', null],
    [EMAIL, 'kopi hujan sor', 'Kata sandi: Kata sandi kurang dari 15 karakter'],
  ])('SINK-12: checks "%s" and "%s" before it sends', async (email, password, problem) => {
    const { server } = await start(sessionAnswer());
    await fill(email, password);
    await press('Buat akun');
    if (!problem) return expectPath(/^\/account$/);
    expect(await screen.findByRole('alert', { name: problem })).toBeOnTheScreen();
    expect(await input('Email')).toHaveDisplayValue(email);
    expect(await input('Kata sandi')).toHaveDisplayValue(password);
    expect(server.sent('POST /v1/accounts')).toHaveLength(0);
    return undefined;
  });

  it('SINK-12: shows the advice and why a password is easy to guess', async () => {
    await start(refusal(422, 'password_too_easy'));
    expect(
      await screen.findByText(
        'Minimal 15 karakter. Pakai kalimat agar mudah diingat. Simbol tidak wajib.',
      ),
    ).toBeOnTheScreen();
    await fill(EMAIL, 'passwordpassword');
    await press('Buat akun');
    expect(await screen.findByText('Terlalu mudah ditebak')).toBeOnTheScreen();
    expect(
      screen.getByText('Coba kalimat dengan kata yang tidak berkaitan. Simbol tidak wajib.'),
    ).toBeOnTheScreen();
  });

  it('SINK-11: offers "Masuk" for an email that has an account', async () => {
    await start(refusal(409, 'email_has_account'));
    await fill();
    await press('Buat akun');
    const notice = await screen.findByLabelText(/^Email ini sudah punya akun/);
    expect(notice).toBeOnTheScreen();
    await press('Masuk');
    await expectPath(/^\/account\/sign-in$/);
    await testRouter.back('/settings');
  });

  it.each<[string, TestReply, string]>([
    [
      'too many accounts',
      refusal(429, 'too_many_accounts', 600),
      'Terlalu banyak akun baru dari jaringan ini. Coba lagi pukul 09.10.',
    ],
    [
      'no internet',
      'no_connection',
      'Langkah ini perlu internet. Sambungkan HP ini, lalu coba lagi.',
    ],
    [
      'a busy server',
      refusal(503, 'server_busy'),
      'Server belum bisa menjawab. Coba lagi sebentar lagi.',
    ],
  ])('SINK-11: tells about %s, keeps the email and still continues', async (_, reply, text) => {
    await start(reply);
    await fill();
    await press('Buat akun');
    expect(await screen.findByRole('alert', { name: text })).toBeOnTheScreen();
    expect(await input('Email')).toHaveDisplayValue(EMAIL);
    await press('Lanjut tanpa akun');
    await expectPath(/^\/settings$/);
    expect(await screen.findByRole('button', { name: /^Belum ada akun/ })).toBeOnTheScreen();
  });

  it('SINK-1: "Lanjut tanpa akun" goes back also after the links between the two pages', async () => {
    const { server } = await start('no_connection');
    await testRouter.back('/settings');
    await press(/^Belum ada akun/);
    await press('Belum punya akun? Buat akun');
    await expectPath(/^\/account\/new$/);
    await press('Lanjut tanpa akun');
    await expectPath(/^\/settings$/);
    expect(server.requests).toEqual([]);
  });

  it('AMAN-5: tells that the app asks for no bank secret, and hides the password', async () => {
    await start('no_connection');
    expect(
      await screen.findByLabelText('Kami tidak pernah meminta PIN, OTP, atau kata sandi bankmu.'),
    ).toBeOnTheScreen();
    expect((await input('Kata sandi')).props.secureTextEntry).toBe(true);
    await press('Tampilkan kata sandi');
    expect((await input('Kata sandi')).props.secureTextEntry).toBe(false);
    expect(within(screen.container).getAllByLabelText('Email')).toHaveLength(1);
  });
});
