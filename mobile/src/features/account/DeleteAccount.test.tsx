import { act, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';
import { countRecords, getAccount } from '@/data/server/accountRepository';
import {
  accountAnswer,
  EMAIL,
  PASSWORD,
  PERMISSION,
  refusal,
  type TestReply,
} from '@/data/server/testServer';
import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { startSignedIn, startWithoutAccount, watchAppState } from '@/test/accountStart';
import { createTestData } from '@/test/createTestData';
import { choose, enterText, expectPath, press } from '@/test/startApp';
import { replaceData } from '@/data/openData';

const account = 'DELETE /v1/account';
const checks = 'POST /v1/password-checks';
const gone = refusal(401, 'account_deleted');
const permission = { status: 201, body: { permission: PERMISSION } };
const heading = (name: string) => screen.findByRole('header', { name });
const question = `Hapus akun ${EMAIL}?`;

afterEach(() => {
  jest.mocked(replaceData).mockReset();
  jest.restoreAllMocks();
});

async function openPassword(choice: RegExp, reply: TestReply | TestReply[] = permission) {
  const phone = await startSignedIn('/settings', { isProved: true });
  phone.server.set(checks, reply);
  await press('Tentang data');
  await press(/^Hapus akun/);
  await press('Lanjut');
  await choose(choice);
  await press('Lanjut');
  await enterText('Kata sandi akun', PASSWORD);
  await press('Lanjut');
  return phone;
}

async function openConfirmation(choice: RegExp) {
  const phone = await openPassword(choice);
  await heading(question);
  return phone;
}

async function mockNewData() {
  const context = await createTestData();
  const deleteOld = jest.fn(async () => undefined);
  jest.mocked(replaceData).mockImplementation(async (fill) => {
    await fill?.(context.database);
    return { context, isEncrypted: true, deleteOld };
  });
  return { context, deleteOld };
}

const keep = /^Simpan di HP ini/;
const remove = /^Hapus juga dari HP ini/;

describe('deletion of the account', () => {
  it('DATA-4, DATA-5: explains what goes, what stays and the backup', async () => {
    await startSignedIn('/account/delete');
    expect(await heading('Hapus akun dan data?')).toBeOnTheScreen();
    for (const text of [
      'Akun tidak bisa dibuka lagi.',
      'Akun dan salinan di server',
      'Setelah ini, kamu memilih disimpan atau dihapus.',
      'HP lain tetap menyimpan catatannya sendiri.',
      /email dan data terkunci paling lama 30 hari/,
    ]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });

  it('DATA-4: a phone without an account does not offer it', async () => {
    await startWithoutAccount('/settings');
    await press('Tentang data, Tahap berikutnya');
    await expectPath(/^\/later\/dataInfo$/);
    expect(screen.queryByText('Hapus akun')).toBeNull();
    await act(async () => router.navigate('/account/delete'));
    await expectPath(/^\/account\/sign-in$/);
  });

  it('UMUM-3: the other rows of "Tentang data" are of a later stage', async () => {
    await startSignedIn('/account/data');
    expect(
      await screen.findByRole('button', { name: 'Ekspor data, Tahap berikutnya' }),
    ).toBeOnTheScreen();
    await press('Hapus data di HP ini, Tahap berikutnya');
    expect(await screen.findByText('Belum tersedia')).toBeOnTheScreen();
  });

  it('decision 143: selects nothing in advance and asks for a selection', async () => {
    const { server } = await startSignedIn('/account/delete');
    await press('Lanjut');
    const radios = await screen.findAllByRole('radio');
    expect(radios).toHaveLength(2);
    for (const radio of radios) expect(radio).not.toBeChecked();
    await press('Lanjut');
    expect(await screen.findByRole('alert', { name: 'Pilih salah satu dulu' })).toBeOnTheScreen();
    expect(server.sent(checks)).toEqual([]);
  });

  it('DATA-4: a wrong password changes nothing', async () => {
    const { context, server } = await openPassword(remove, refusal(403, 'password_wrong'));
    expect(await screen.findByText('Kata sandi salah')).toBeOnTheScreen();
    expect(server.sent(account)).toEqual([]);
    expect(await countRecords(context)).toBe(1);
  });

  it('AMAN-4: five wrong passwords start the wait', async () => {
    await openPassword(keep, refusal(429, 'too_many_passwords', 900));
    expect(await heading('Tunggu 15 menit, ya')).toBeOnTheScreen();
    await press('Kembali');
    expect(await heading('Catatan di HP ini?')).toBeOnTheScreen();
  });

  it('DATA-4: keeps the records after two confirmations', async () => {
    const { context, server } = await openConfirmation(keep);
    expect(screen.getByText('Tindakan ini permanen dan tidak bisa dibatalkan.')).toBeOnTheScreen();
    expect(screen.getByText('1 catatan di HP ini disimpan')).toBeOnTheScreen();
    expect(server.sent(account)).toEqual([]);
    server.set(account, { status: 204 });
    await press('Ya, hapus akun');
    expect(await heading('Akunmu sudah dihapus')).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(`dikirim ke ${EMAIL}`))).toBeOnTheScreen();
    expect(server.sent(account)).toHaveLength(1);
    await press('Ke Beranda');
    await expectPath(/^\/$/);
    expect(await screen.findByRole('button', { name: /^Saldo pribadi/ })).toBeOnTheScreen();
    expect(await countRecords(context)).toBe(1);
    expect((await listWallets(context))[0]?.balance).toEqual(rupiah(80_000));
    expect(await getAccount(context)).toBeNull();
  });

  it('DATA-4: deletes the records after the server deleted the account', async () => {
    const { context, server } = await openConfirmation(remove);
    expect(screen.getByText('1 catatan di HP ini juga dihapus')).toBeOnTheScreen();
    expect(await countRecords(context)).toBe(1);
    server.set(account, { status: 204 });
    const next = await mockNewData();
    await press('Ya, hapus akun');
    expect(await heading('Akun dan catatan dihapus')).toBeOnTheScreen();
    await waitFor(() => expect(next.deleteOld).toHaveBeenCalledTimes(1));
    await expect(countRecords(context)).rejects.toThrow();
    expect(await countRecords(next.context)).toBe(0);
    expect(await listWallets(next.context)).toEqual([]);
    await press('Mulai dari awal');
    await expectPath(/^\/onboarding$/);
    expect(await heading('Catat uang, tahu sisanya.')).toBeOnTheScreen();
    expect(await getAccount(next.context)).toBeNull();
    expect(router.canGoBack()).toBe(false);
  });

  it('DATA-4: "Batal" on the first and on the second page changes nothing', async () => {
    const { context, server } = await openConfirmation(remove);
    await press('Batal');
    await expectPath(/^\/account\/data$/);
    await press(/^Hapus akun/);
    await heading('Hapus akun dan data?');
    await press('Batal');
    await expectPath(/^\/account\/data$/);
    expect(server.sent(account)).toEqual([]);
    expect(await countRecords(context)).toBe(1);
    expect(await getAccount(context)).toMatchObject({ endReason: null, deletionChoice: null });
  });

  it('the back button goes one step back and keeps the selection', async () => {
    await openConfirmation(remove);
    await act(async () => router.back());
    expect(await heading('Masukkan kata sandi')).toBeOnTheScreen();
    await act(async () => router.back());
    expect(await screen.findByRole('radio', { name: remove })).toBeChecked();
  });

  it.each<[string, TestReply, RegExp]>([
    ['no internet', 'no_connection', /perlu internet/],
    ['a busy server', refusal(503, 'server_busy'), /Server menolak/],
  ])('DATA-4: %s deletes nothing and tells it', async (_, reply, text) => {
    const { context, server } = await openConfirmation(remove);
    if (reply === 'no_connection') server.set('GET /v1/account', reply);
    server.set(account, reply);
    await press('Ya, hapus akun');
    expect(await heading('Belum ada yang dihapus')).toBeOnTheScreen();
    expect(screen.getByText(text)).toBeOnTheScreen();
    expect(await countRecords(context)).toBe(1);
    expect(await getAccount(context)).toMatchObject({ endReason: null });
  });

  it('DATA-4: an old permission asks for the password again', async () => {
    const { server } = await openConfirmation(keep);
    server.set(account, refusal(403, 'permission_refused'));
    await press('Ya, hapus akun');
    expect(await heading('Masukkan kata sandi')).toBeOnTheScreen();
    expect(
      screen.getByRole('alert', { name: /^Kata sandi perlu dimasukkan lagi/ }),
    ).toBeOnTheScreen();
  });

  it.each([
    [keep, 'Akunmu sudah dihapus', 1],
    [remove, 'Akun dan catatan dihapus', 0],
  ])('DATA-4: a lost answer obeys the selection %s later', async (choice, title, count) => {
    const appState = watchAppState();
    const { context, server } = await openConfirmation(choice);
    const next = await mockNewData();
    const correct = { status: 200, body: accountAnswer(true) };
    server.set('GET /v1/account', [correct, 'no_connection']);
    server.set(account, 'lost_answer');
    await press('Ya, hapus akun');
    expect(await heading('Server belum menjawab')).toBeOnTheScreen();
    expect(await countRecords(context)).toBe(1);
    server.set('GET /v1/account', gone);
    await appState.open();
    expect(await heading(title)).toBeOnTheScreen();
    expect(next.deleteOld).toHaveBeenCalledTimes(1 - count);
    expect(await countRecords(count === 1 ? context : next.context)).toBe(count);
    expect(server.sent(account)).toHaveLength(1);
  });

  it('DATA-4: a deletion on another phone is told, and the records stay', async () => {
    const appState = watchAppState();
    const { context, server } = await startSignedIn('/');
    await screen.findByRole('button', { name: /^Saldo pribadi/ });
    server.set('GET /v1/account', gone);
    await appState.open();
    expect(await heading('Akun ini sudah tidak ada')).toBeOnTheScreen();
    expect(screen.getByText(/1 catatan di HP ini tetap ada/)).toBeOnTheScreen();
    await press('Ke Beranda');
    await expectPath(/^\/$/);
    expect(await countRecords(context)).toBe(1);
  });
});
