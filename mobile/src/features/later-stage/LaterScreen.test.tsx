import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { LaterScreen } from './LaterScreen';

const names = {
  budget: 'Anggaran',
  bills: 'Tagihan',
  reports: 'Laporan',
  recurring: 'Transaksi rutin',
  import: 'Impor transaksi',
  startDay: 'Awal bulan',
  notifications: 'Notifikasi',
  security: 'Keamanan',
  dataInfo: 'Tentang data',
  aiFeatures: 'Fitur AI',
  receiptPhotos: 'Simpan foto struk',
  sharedWallets: 'Dompet bersama',
  wealth: 'Kekayaan pribadi',
  camera: 'Kamera',
  account: 'Akun',
};
const show = () =>
  renderRouter({ index: () => null, 'later/[part]': LaterScreen }, { initialUrl: '/' });

describe('LaterScreen', () => {
  it.each(Object.entries(names))(
    'UMUM-3, UMUM-7: /later/%s names the part "%s" and shows no amount',
    async (part, name) => {
      await show();
      await testRouter.push(`/later/${part}`);
      expect(screen.getByText(name)).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'Belum tersedia' })).toBeOnTheScreen();
      expect(screen.getByText('Bagian ini dibuat di tahap berikutnya')).toBeOnTheScreen();
      expect(screen.getByText('Halaman ini hanya ada di versi uji.')).toBeOnTheScreen();
      expect(screen.queryByText(/Rp|\d/)).toBeNull();
    },
  );

  it.each([0, 1])('UMUM-7: "Kembali" number %d goes back to the page before', async (position) => {
    await show();
    await testRouter.push('/later/account');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Kembali' })[position]!);
    expect(screen).toHavePathname('/');
  });

  it('shows an unknown part without a name', async () => {
    await show();
    await testRouter.push('/later/unknown');
    expect(screen.getByText('Bagian ini dibuat di tahap berikutnya')).toBeOnTheScreen();
    expect(screen.queryByText('unknown')).toBeNull();
  });
});
