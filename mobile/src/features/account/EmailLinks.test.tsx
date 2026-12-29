import { act, waitFor } from '@testing-library/react-native';
import { startActivityAsync } from 'expo-intent-launcher';
import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';
import { Platform } from 'react-native';
import {
  accountAnswer,
  EMAIL,
  PASSWORD,
  refusal,
  RESET_TOKEN,
  sessionAnswer,
  type TestReply,
} from '@/data/server/testServer';
import { startSignedIn, startWithoutAccount, watchAppState } from '@/test/accountStart';
import { enterText, expectPath, press } from '@/test/startApp';

jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  openURL: jest.fn(),
}));
jest.mock('expo-intent-launcher', () => ({ startActivityAsync: jest.fn() }));

const links = 'POST /v1/email-proofs/links';
const resets = 'POST /v1/password-resets';
const sent = { status: 202 };
const heading = (name: string) => screen.findByRole('header', { name });

afterEach(() => jest.restoreAllMocks());

describe('proof of the email', () => {
  it('SINK-22: a new link shows "Tautan dikirim lagi"', async () => {
    const { server } = await startSignedIn('/account');
    server.set(links, sent);
    expect(await screen.findByText(new RegExp(`Kami kirim tautan ke ${EMAIL}`))).toBeOnTheScreen();
    await press('Kirim tautan lagi');
    expect(await screen.findByText('Tautan dikirim lagi')).toBeOnTheScreen();
    expect(server.sent(links)).toHaveLength(1);
  });

  it('SINK-22: tells that the email is not sent without internet, and works after it', async () => {
    const { server } = await startSignedIn('/account');
    server.set(links, ['no_connection', sent]);
    await press('Kirim tautan lagi');
    expect(await heading('Email belum terkirim')).toBeOnTheScreen();
    expect(screen.getByText(/tanpa internet/)).toBeOnTheScreen();
    expect(screen.queryByText('Tautan dikirim lagi')).toBeNull();
    await press('Kirim tautan lagi');
    expect(await screen.findByText('Tautan dikirim lagi')).toBeOnTheScreen();
  });

  it('SINK-22: tells when a request that is too soon can work', async () => {
    const { server } = await startSignedIn('/account');
    server.set(links, refusal(429, 'too_many_links', 1_800));
    await press('Kirim tautan lagi');
    expect(
      await screen.findByRole('alert', {
        name: 'Terlalu banyak tautan diminta. Coba lagi pukul 09.30.',
      }),
    ).toBeOnTheScreen();
  });

  it('SINK-22: sees a proof from another device when the app opens again', async () => {
    const appState = watchAppState();
    const { server } = await startSignedIn('/account');
    await heading('Buka tautan di emailmu');
    server.set('GET /v1/account', { status: 200, body: accountAnswer(true) });
    await appState.open();
    expect(await heading('Email sudah terbukti')).toBeOnTheScreen();
    await press('Lanjut ke sinkronisasi');
    await expectPath(/^\/account\/sync$/);
  });

  describe('SINK-22: "Buka aplikasi email"', () => {
    const phones = [
      { system: 'android', open: startActivityAsync, other: openURL },
      { system: 'ios', open: openURL, other: startActivityAsync },
    ] as const;
    const targets = {
      android: ['android.intent.action.MAIN', { category: 'android.intent.category.APP_EMAIL' }],
      ios: ['message:'],
    };
    const failure = { name: /^Aplikasi email tidak bisa dibuka/ };

    beforeEach(() => {
      jest.mocked(openURL).mockReset().mockResolvedValue(true);
      jest.mocked(startActivityAsync).mockReset().mockResolvedValue({ resultCode: 0 });
    });

    it.each(phones)('opens the inbox on $system', async ({ system, open, other }) => {
      jest.replaceProperty(Platform, 'OS', system);
      await startSignedIn('/account');
      await press('Buka aplikasi email');
      await waitFor(() => expect(open).toHaveBeenCalledWith(...targets[system]));
      expect(other).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert', failure)).toBeNull();
    });

    it.each(phones)('tells on $system that there is no email app', async ({ system, open }) => {
      jest.replaceProperty(Platform, 'OS', system);
      jest
        .mocked<(...values: never[]) => Promise<unknown>>(open)
        .mockRejectedValueOnce(new Error('no app'));
      await startSignedIn('/account');
      await press('Buka aplikasi email');
      expect(await screen.findByRole('alert', failure)).toBeOnTheScreen();
      await press('Buka aplikasi email');
      await waitFor(() => expect(screen.queryByRole('alert', failure)).toBeNull());
    });
  });
});

describe('page "Lupa kata sandi?"', () => {
  async function ask(email: string, reply: TestReply) {
    const { server } = await startWithoutAccount('/account/sign-in');
    server.set(resets, reply);
    await press('Lupa kata sandi?');
    await enterText('Email', email);
    await press('Kirim tautan');
    return server;
  }

  it.each([EMAIL, 'budi@example.com'])('SINK-11: shows the same text for %s', async (email) => {
    const server = await ask(email, sent);
    expect(await heading('Periksa emailmu')).toBeOnTheScreen();
    expect(
      screen.getByText(
        `Kalau ${email} terdaftar, tautan untuk membuat kata sandi baru sudah dikirim.`,
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Tautan berlaku 1 jam dan hanya bisa dipakai sekali. Kalau belum ada, periksa juga folder spam.',
      ),
    ).toBeOnTheScreen();
    expect(server.sent(resets)[0]?.body).toEqual({ email });
    await press('Kembali ke Masuk');
    await expectPath(/^\/account\/sign-in$/);
  });

  it('SINK-11, SINK-17: keeps the email without internet, and explains the records', async () => {
    await ask(EMAIL, 'no_connection');
    expect(
      await screen.findByRole('alert', { name: /^Langkah ini perlu internet/ }),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Periksa emailmu')).toBeNull();
    expect(await screen.findByLabelText('Email')).toHaveDisplayValue(EMAIL);
    expect(screen.getByText(/bukan catatanmu.*HP lama atau kode pemulihan/)).toBeOnTheScreen();
  });

  it('checks the email before it sends', async () => {
    const server = await ask('sari@', sent);
    expect(await screen.findByText('Email belum benar')).toBeOnTheScreen();
    expect(server.requests).toEqual([]);
  });
});

describe('link of a new password', () => {
  const check = 'POST /v1/password-resets/check';
  const complete = 'POST /v1/password-resets/complete';
  const ok = { status: 204 };
  const invalid = refusal(404, 'link_not_valid');
  const expired = 'Tautan tidak berlaku lagi';

  async function open(token: string, reply: TestReply | TestReply[] = ok) {
    const { server } = await startWithoutAccount('/');
    server.set(check, reply);
    await act(async () => router.navigate(`/password-reset#${token}`));
    return server;
  }

  async function save(password: string) {
    await waitFor(() => expect(screen.getByLabelText('Kata sandi baru')).toBeEnabled());
    await enterText('Kata sandi baru', password);
    await press('Simpan kata sandi');
  }

  it('SINK-11: makes a new password one time and opens "Masuk"', async () => {
    const server = await open(RESET_TOKEN);
    server.set(complete, ok);
    expect(await heading('Buat kata sandi baru')).toBeOnTheScreen();
    expect(screen.getByText(/bukan catatanmu.*HP lama atau kode pemulihan/)).toBeOnTheScreen();
    expect(screen.getByText(/^Kami tidak pernah meminta PIN/)).toBeOnTheScreen();
    await save(PASSWORD);
    expect(await heading('Kata sandi sudah diganti')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Masuk dengan kata sandi barumu. Semua HP lain dikeluarkan. Catatan di HP ini tidak berubah.',
      ),
    ).toBeOnTheScreen();
    expect(server.sent(complete)[0]?.body).toEqual({ token: RESET_TOKEN, password: PASSWORD });
    server.set('POST /v1/sessions', sessionAnswer(true));
    await press('Masuk');
    await expectPath(/^\/account\/sign-in$/);
  });

  it('SINK-12: a refused password keeps the link', async () => {
    const server = await open(RESET_TOKEN);
    server.set(complete, [refusal(422, 'password_too_easy'), ok]);
    await save('terlalu pendek');
    expect(await screen.findByText('Kata sandi kurang dari 15 karakter')).toBeOnTheScreen();
    expect(server.sent(complete)).toEqual([]);
    await save('passwordpassword');
    expect(await screen.findByText('Terlalu mudah ditebak')).toBeOnTheScreen();
    await save(PASSWORD);
    expect(await heading('Kata sandi sudah diganti')).toBeOnTheScreen();
  });

  it('SINK-11: an old or used link offers a new one', async () => {
    await open(RESET_TOKEN, invalid);
    expect(await heading(expired)).toBeOnTheScreen();
    await press('Minta tautan baru');
    await expectPath(/^\/account\/forgot-password$/);
  });

  it('SINK-11: a link that another person used during the input is not valid', async () => {
    const server = await open(RESET_TOKEN);
    server.set(complete, invalid);
    await save(PASSWORD);
    expect(await heading(expired)).toBeOnTheScreen();
  });

  it.each(['', 'short', `${RESET_TOKEN}x`, '%00<script>'])(
    'SINK-11: the wrong link "%s" sends no request',
    async (token) => {
      const server = await open(token);
      expect(await heading(expired)).toBeOnTheScreen();
      expect(server.requests).toEqual([]);
    },
  );

  it('SINK-11: checks the link again after the internet comes back', async () => {
    await open(RESET_TOKEN, ['no_connection', ok]);
    expect(await heading('Tautan belum bisa diperiksa')).toBeOnTheScreen();
    expect(screen.queryByText(expired)).toBeNull();
    await press('Coba lagi');
    expect(await heading('Buat kata sandi baru')).toBeOnTheScreen();
  });

  it('SINK-11: a cold start with the link opens the page, and back opens Beranda', async () => {
    await startWithoutAccount(`/password-reset#${RESET_TOKEN.slice(1)}`);
    expect(await heading(expired)).toBeOnTheScreen();
    await press('Kembali');
    await expectPath(/^\/$/);
  });
});
