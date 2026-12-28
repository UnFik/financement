import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen, testRouter } from 'expo-router/testing-library';
import { createTestData } from './createTestData';
import { choose, enterText, expectPath, press, pressKeys, startApp } from './startApp';

const money = (amount: string) => `Rp\u00a0${amount}`;

async function expectHome(balance: string, moneyIn: string, moneyOut: string) {
  await expectPath(/^\/$/);
  const amounts = [
    `Saldo pribadi ${money(balance)}`,
    `Masuk ${money(moneyIn)}`,
    `Keluar ${money(moneyOut)}`,
  ];
  expect(await screen.findByRole('button', { name: amounts.join(', ') })).toBeOnTheScreen();
}

async function expectWallets(cash: string, bank: string) {
  await testRouter.push('/wallets');
  expect(
    await screen.findByRole('button', { name: `Tunai, Tunai, ${money(cash)}` }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: `Rekening bank, Rekening Utama, ${money(bank)}` }),
  ).toBeOnTheScreen();
  await testRouter.back('/');
}

async function finish() {
  await press('Simpan');
  await expectPath(/\/saved$/);
  await press('Selesai');
}

async function selectType(name: string) {
  await press('Pengeluaran');
  await choose(name);
}

async function openRecord(name: RegExp) {
  await testRouter.push('/records');
  await press(name);
  await expectPath(/^\/records\/[^/]+$/);
}

const goBackTo = (path: '/' | '/wallets') => act(async () => router.dismissTo(path));
const goHome = () => goBackTo('/');

async function expectLastNumbers() {
  await expectWallets('25.000', '5.947.500');
  await testRouter.push('/records');
  expect(
    await screen.findByRole('header', { name: `Hari ini, −${money('122.500')}` }),
  ).toBeOnTheScreen();
  await enterText('Cari nama transaksi', 'Parkir');
  expect(
    await screen.findByRole('header', { name: `Sab, 19 Des, −${money('5.000')}` }),
  ).toBeOnTheScreen();
  await goHome();
  await testRouter.push('/wallets');
  await press(/^Tunai, Tunai/);
  await press(/Lihat hitungan$/);
  expect(await screen.findByLabelText(`Saldo awal, 19 Des, ${money('105.000')}`)).toBeOnTheScreen();
  await goHome();
}

it('main story: shows the correct numbers after each step', async () => {
  const context = await createTestData();
  await startApp(context);

  await press('Mulai');
  await press('Lanjut');
  await press(`Saldo awal, ${money('0')}`);
  await pressKeys('1', '0', '0', '000', 'Simpan');
  await enterText('Nama dompet', 'Tunai');
  await press('Mulai mencatat');
  await press(`Saldo pribadi ${money('100.000')}`);

  await press('Tambah dompet');
  await press('Jenis, Tunai');
  await choose(/^Rekening bank/);
  await press(`Saldo awal, ${money('0')}`);
  await pressKeys('1', '000', '000', 'Simpan');
  await enterText('Nama dompet', 'Rekening Utama');
  await press('Simpan');
  await screen.findByRole('header', { name: 'Hitungan saldo' });
  await goHome();
  await expectWallets('100.000', '1.000.000');

  await press('Catat transaksi');
  await pressKeys('2', '5', '5', '0', '0');
  await enterText('Nama', 'Makan');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
  await finish();
  await expectHome('1.074.500', '0', '25.500');
  await expectWallets('74.500', '1.000.000');

  await press('Catat transaksi');
  await selectType('Pemasukan');
  await pressKeys('5', '000', '000');
  await enterText('Nama', 'Gaji');
  await press('Kategori, Pilih kategori');
  await choose(/^Gaji/);
  await press(/^Dompet, /);
  await choose(/^Rekening Utama/);
  await finish();
  await expectHome('6.074.500', '5.000.000', '25.500');
  await expectWallets('74.500', '6.000.000');

  await press('Catat transaksi');
  await selectType('Transfer');
  await pressKeys('5', '0', '000');
  await enterText('Nama', 'Tarik tunai');
  await press('Tukar Dari dan Ke');
  await press(/^Biaya transfer/);
  await pressKeys('2', '5', '0', '0', 'Simpan');
  await finish();
  await expectHome('6.072.000', '5.000.000', '28.000');
  await expectWallets('124.500', '5.947.500');

  await press('Catat transaksi');
  await pressKeys('1', '0', '0', '000');
  await enterText('Nama', 'Belanja dapur');
  await press('Kategori, Pilih kategori');
  await press(/^Bagi ke beberapa kategori/);
  await press('Tambah kategori');
  await choose(/^Makan & Minum/);
  await pressKeys('7', '0', '000', 'Simpan');
  await press('Tambah kategori');
  await choose(/^Rumah/);
  await pressKeys('3', '0', '000', 'Simpan');
  await press('Simpan');
  await finish();
  await expectHome('5.972.000', '5.000.000', '128.000');
  await expectWallets('24.500', '5.947.500');

  await openRecord(/^Makan, /);
  await press('Ubah transaksi');
  await press(`Nominal, ${money('25.500')}`);
  for (let digit = 0; digit < 5; digit += 1) await press('Hapus angka');
  await pressKeys('2', '0', '000', 'Simpan');
  await press('Simpan perubahan');
  await expectPath(/^\/records\/[^/]+$/);
  await goHome();
  await expectHome('5.977.500', '5.000.000', '122.500');
  await expectWallets('30.000', '5.947.500');

  await openRecord(/^Belanja dapur, /);
  await press('Hapus transaksi');
  await press('Hapus');
  await expectPath(/^\/trash$/);
  await goHome();
  await expectHome('6.077.500', '5.000.000', '22.500');
  await expectWallets('130.000', '5.947.500');

  await testRouter.push('/trash');
  await press('Pulihkan Belanja dapur');
  await expectPath(/^\/records$/);
  await goHome();
  await expectHome('5.977.500', '5.000.000', '122.500');
  await expectWallets('30.000', '5.947.500');

  await testRouter.push('/wallets');
  await press(/^Tunai, Tunai/);
  await press('Sesuaikan saldo');
  await press(`Saldo sebenarnya, ${money('30.000')}`);
  for (let digit = 0; digit < 5; digit += 1) await press('Hapus angka');
  await pressKeys('2', '5', '000', 'Simpan');
  await press('Simpan penyesuaian');
  await expectPath(/^\/wallets\/[^/]+$/);
  await goHome();
  await expectHome('5.972.500', '5.000.000', '122.500');
  await expectWallets('25.000', '5.947.500');

  await press('Catat transaksi');
  await pressKeys('5', '000');
  await enterText('Nama', 'Parkir');
  await press('Kategori, Pilih kategori');
  await choose(/^Transportasi/);
  await press(/^Dompet, /);
  await choose(/^Tunai/);
  await press('Pribadi · Hari ini');
  await press(/19 Des/);
  await press(/^Pakai/);
  await press('Simpan');
  await press('Majukan saldo awal ke 19 Des');
  await expectPath(/\/saved$/);
  await press('Selesai');
  await expectHome('5.972.500', '5.000.000', '127.500');
  await expectWallets('25.000', '5.947.500');

  await testRouter.push('/wallets');
  await press('Tambah dompet');
  await enterText('Nama dompet', 'Dompet lama');
  await press('Simpan');
  await screen.findByRole('header', { name: 'Hitungan saldo' });
  await goBackTo('/wallets');
  await press(`Tunai, Dompet lama, ${money('0')}`);
  await press('Ubah dompet');
  await press('Arsipkan dompet');
  await press('Arsipkan');
  await screen.findByText('2 dompet');
  await goHome();
  await expectHome('5.972.500', '5.000.000', '127.500');

  await expectLastNumbers();
  await screen.unmount();
  await startApp(context);
  await expectHome('5.972.500', '5.000.000', '127.500');
  await expectLastNumbers();
}, 60_000);
