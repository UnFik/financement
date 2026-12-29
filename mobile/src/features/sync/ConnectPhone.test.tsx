import {
  enterPassword,
  heading,
  openSync,
  pairWithWallet,
  press,
  screen,
  shows,
  soon,
  waitFor,
} from '@/test/syncPages';
import { act } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { checkAccount, signIn } from '@/data/server/accountRepository';
import { checkJoinQr, makeJoinQr } from '@/data/sync/openRecords';
import { openAgain, setInternet } from '@/test/signals';
import { lostAnswer } from '@/test/sync/network';
import { createPhone, mustSync, startSync, startTeam, type Phone } from '@/test/sync/phones';

const mockCamera = {
  isAllowed: true,
  answer: true,
  asked: 0,
  onScan: undefined as ((result: { data: string }) => void) | undefined,
};

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('expo-camera', () => {
  const { useState } = jest.requireActual<typeof import('react')>('react');
  const read = () => ({ granted: mockCamera.isAllowed, canAskAgain: mockCamera.asked === 0 });
  return {
    CameraView: ({ onBarcodeScanned }: { onBarcodeScanned?: typeof mockCamera.onScan }) => {
      mockCamera.onScan = onBarcodeScanned;
      return null;
    },
    useCameraPermissions: () => {
      const [permission, setPermission] = useState(read);
      const ask = async () => {
        mockCamera.asked += 1;
        mockCamera.isAllowed = mockCamera.answer;
        setPermission(read());
      };
      return [permission, ask, async () => setPermission(read())];
    },
  };
});

const team = startTeam();
const locked = (phone: Phone) => checkJoinQr(phone.context);

beforeEach(() => {
  Object.assign(mockCamera, { isAllowed: true, answer: true, asked: 0, onScan: undefined });
});

async function qrOf({ context, name }: Phone) {
  const qr = await makeJoinQr(context, name);
  if (qr === 'open') throw new Error('The records are open.');
  return qr.text;
}

async function prepareThird() {
  const phones = await pairWithWallet(team);
  const third = await createPhone('HP C');
  await signIn(third.context, phones.credentials);
  return { ...phones, third, text: await qrOf(third) };
}

async function openScan(phone: Phone) {
  await openSync(phone);
  await press(/^HP di akunmu/);
  await press('Hubungkan HP baru');
  await shows('Arahkan ke QR di HP baru');
}

const scan = async (data: string) => {
  await waitFor(() => expect(mockCamera.onScan).toBeDefined());
  await act(async () => mockCamera.onScan?.({ data }));
};

it('SINK-16, SINK-23: opens the records on the new phone after the password', async () => {
  const { first, third, text } = await prepareThird();
  await openScan(first);
  await scan(text);
  await heading('Buka catatan di HP baru?');
  expect(mockCamera.onScan).toBeUndefined();
  expect(await locked(third)).toBe('waiting');
  await press('Lanjut');
  await enterPassword('Buka di HP baru', 'bukan kata sandi ini');
  await shows(/^Catatan di HP baru tetap terkunci/);
  expect(await locked(third)).toBe('waiting');
  await enterPassword('Buka di HP baru');
  await heading('HP baru terhubung');
  expect(await locked(third)).toBe('open');
  await mustSync(third);
  await press('Selesai');
  await shows('3 HP bisa membuka catatan di akunmu.');
  await waitFor(() => screen.getByRole('button', { name: /^Lepas HP C/ }), soon);
});

it('SINK-16: "Batal" and "Kembali" give no access', async () => {
  const { first, third, text } = await prepareThird();
  await openScan(first);
  await scan(text);
  await heading('Buka catatan di HP baru?');
  await press('Batal');
  await scan(text);
  await press('Lanjut');
  await waitFor(() => screen.getByLabelText('Kata sandi akun'));
  await press('Kembali');
  await shows('Arahkan ke QR di HP baru');
  expect(await locked(third)).toBe('waiting');
});

it('SINK-16: refuses a QR of another account, an old QR, a used QR and other text', async () => {
  const openURL = jest.spyOn(Linking, 'openURL');
  const { first, third, text } = await prepareThird();
  const stranger = await createPhone('HP X');
  await team.signUp(stranger);
  await checkAccount(stranger.context);
  await startSync(stranger);
  await mustSync(stranger);
  await team.server.change('UPDATE joins SET expires_at = 1');
  await openScan(first);
  await scan('https://example.com/unduh');
  await heading('QR ini tidak cocok');
  await shows(/^Tidak ada yang dibuka/);
  await press('Pindai lagi');
  await scan(text);
  await heading('Buka catatan di HP baru?');
  await press('Lanjut');
  await enterPassword('Buka di HP baru');
  await heading('QR ini tidak cocok');
  const used = await qrOf(third);
  await press('Pindai lagi');
  await scan(used);
  await press('Lanjut');
  await enterPassword('Buka di HP baru');
  await heading('HP baru terhubung');
  await press('Selesai');
  await press('Hubungkan HP baru');
  await scan(used);
  await heading('QR ini tidak cocok');
  expect(openURL).not.toHaveBeenCalled();
});

it('SINK-16: refuses the QR of a phone in another account', async () => {
  const { first } = await pairWithWallet(team);
  const owner = await createPhone('HP X');
  const credentials = await team.signUp(owner);
  await startSync(owner);
  await mustSync(owner);
  const other = await createPhone('HP Y');
  await signIn(other.context, credentials);
  await openScan(first);
  await scan(await qrOf(other));
  await heading('QR ini tidak cocok');
  expect(await locked(other)).toBe('waiting');
});

it('SINK-16: tells the cause without internet, and does not guess after a lost answer', async () => {
  const { first, third, text } = await prepareThird();
  await openScan(first);
  await scan(text);
  await press('Lanjut');
  await setInternet(false);
  team.network.goOffline();
  await enterPassword('Buka di HP baru');
  await heading('HP baru belum terhubung');
  await shows(/^HP ini sedang tanpa internet/);
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  team.network.on('POST /v1/copy/keys', async (sent, pass) => {
    team.network.goOffline();
    return lostAnswer(sent, pass);
  });
  await enterPassword('Buka di HP baru');
  await heading('Belum pasti HP baru terhubung');
  team.network.goOnline();
  await press('Periksa HP di akunmu');
  await shows(/HP bisa membuka catatan di akunmu/);
  expect(await locked(third)).toBe('open');
});

it('PRIV-3: asks for the camera only on the scan, and a refusal explains the code', async () => {
  mockCamera.isAllowed = false;
  mockCamera.answer = false;
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const { first } = await pairWithWallet(team);
  await openSync(first);
  await press(/^HP di akunmu/);
  await shows('2 HP bisa membuka catatan di akunmu.');
  expect(mockCamera.asked).toBe(0);
  await press('Hubungkan HP baru');
  await heading('Kamera belum diizinkan');
  expect(mockCamera.asked).toBe(1);
  await shows(/mengetik kode pemulihan di HP baru/);
  await press('Buka pengaturan HP');
  expect(openSettings).toHaveBeenCalledTimes(1);
  mockCamera.isAllowed = true;
  await openAgain();
});
