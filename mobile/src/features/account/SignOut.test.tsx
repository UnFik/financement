import { screen } from 'expo-router/testing-library';
import { countRecords, getAccount } from '@/data/server/accountRepository';
import { EMAIL, PASSWORD, refusal, sessionAnswer } from '@/data/server/testServer';
import { startSignedIn, startWithoutAccount, watchAppState } from '@/test/accountStart';
import { enterText, expectPath, press } from '@/test/startApp';

const sessions = 'DELETE /v1/sessions';
const heading = (name: string) => screen.findByRole('header', { name });

afterEach(() => jest.restoreAllMocks());

describe('sign-out of all devices', () => {
  async function openQuestion() {
    const phone = await startSignedIn('/settings', { isProved: true });
    await press('Keamanan');
    await expectPath(/^\/account\/security$/);
    await press(/^Keluar dari semua perangkat/);
    await screen.findByText('Kamu perlu masuk lagi untuk membuka akun di setiap perangkat.');
    return phone;
  }

  it('AMAN-4: signs out here and keeps the records', async () => {
    const { context, server } = await openQuestion();
    server.set(sessions, { status: 204 });
    await press('Ya, keluar');
    expect(await heading('Masuk lagi di HP ini')).toBeOnTheScreen();
    expect(server.sent(sessions)).toHaveLength(1);
    expect(await getAccount(context)).toMatchObject({ endReason: 'signed_out_everywhere' });
    expect(await countRecords(context)).toBe(1);
  });

  it('AMAN-4: "Batal" changes nothing', async () => {
    const { context, server } = await openQuestion();
    await press('Batal');
    expect(server.sent(sessions)).toEqual([]);
    expect(await getAccount(context)).toMatchObject({ endReason: null });
  });

  it('AMAN-4: without internet nobody is signed out', async () => {
    const { context, server } = await openQuestion();
    server.set(sessions, 'no_connection');
    await press('Ya, keluar');
    expect(
      await screen.findByRole('alert', { name: /^Langkah ini perlu internet/ }),
    ).toBeOnTheScreen();
    expect(await getAccount(context)).toMatchObject({ endReason: null });
  });

  it('UMUM-3: the app lock is of a later stage', async () => {
    await startSignedIn('/account/security');
    await press('Kunci aplikasi, Tahap berikutnya');
    expect(await screen.findByText('Belum tersedia')).toBeOnTheScreen();
  });

  it('UMUM-7: without an account "Keamanan" opens the page of a later stage', async () => {
    await startWithoutAccount('/settings');
    await press('Keamanan, Tahap berikutnya');
    await expectPath(/^\/later\/security$/);
  });
});

describe('a session that ended', () => {
  it.each([
    ['password_changed', 'Kata sandi akunmu sudah diganti, jadi semua HP lain dikeluarkan.'],
    ['signed_out_everywhere', 'Akunmu dikeluarkan dari semua perangkat, termasuk HP ini.'],
    ['phone_removed', 'HP ini sudah dilepas dari akunmu.'],
    ['session_ended', 'Sesi akunmu di HP ini sudah berakhir.'],
  ] as const)(
    'SINK-13: tells the reason %s and continues without a sign-in',
    async (code, text) => {
      const appState = watchAppState();
      const { context, server } = await startSignedIn('/');
      await screen.findByRole('button', { name: /^Saldo pribadi/ });
      server.set('GET /v1/account', refusal(401, code));
      await appState.open();
      await expectPath(/^\/account$/);
      expect(await heading('Masuk lagi di HP ini')).toBeOnTheScreen();
      expect(screen.getByText(text)).toBeOnTheScreen();
      await press('Lanjut tanpa masuk');
      await expectPath(/^\/$/);
      expect(await countRecords(context)).toBe(1);
      expect(await screen.findByRole('button', { name: /^Saldo pribadi/ })).toBeOnTheScreen();
    },
  );

  it('SINK-13: signs in again with the known email', async () => {
    const { context, server } = await startSignedIn('/account', { isProved: true });
    await heading('Email sudah terbukti');
    server.set(sessions, { status: 204 });
    await context.database.run(
      "UPDATE account SET session = NULL, end_reason = 'password_changed'",
    );
    await press('Nanti saja');
    await press('Pengaturan');
    await press(`${EMAIL}, Masuk lagi di HP ini`);
    await press('Masuk');
    expect(await screen.findByLabelText('Email')).toHaveDisplayValue(EMAIL);
    server.set('POST /v1/sessions', sessionAnswer(true));
    await enterText('Kata sandi', PASSWORD);
    await press('Masuk');
    expect(await heading('Email sudah terbukti')).toBeOnTheScreen();
    expect(await getAccount(context)).toMatchObject({ endReason: null });
    await press('Kembali');
    await expectPath(/^\/settings$/);
  });
});
