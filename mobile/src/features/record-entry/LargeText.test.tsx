import { fireEvent, waitFor, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { isValidElement } from 'react';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { resetWindow, setWindow } from '@/test/setWindow';
import { placeViews } from '@/test/placeViews';
import { startApp } from '@/test/startApp';

async function openForm(fontScale: number) {
  const data = await createTestData();
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await setWindow({ width: 360, height: 640, fontScale });
  await startApp(data, '/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
}

const scrolling = () => {
  const [form] = screen.container.queryAll(({ type }) => type === 'RCTScrollView');
  return within(form!);
};
const isAmount = (part: unknown) =>
  isValidElement<{ accessibilityLabel?: string }>(part) &&
  !!part.props.accessibilityLabel?.startsWith('Nominal, ');
const partsThatScroll = ['Pribadi · Hari ini', 'Kategori, Pilih kategori', 'Dompet, Tunai'];

describe('entry form with large text on a small screen', () => {
  afterEach(resetWindow);

  it('AKSES-3: the type and all fields scroll, and the keypad and "Simpan" stay in place', async () => {
    await openForm(2);
    for (const name of ['Pengeluaran', ...partsThatScroll]) {
      expect(scrolling().getByRole('button', { name })).toBeOnTheScreen();
    }
    expect(scrolling().getByLabelText('Nama')).toBeOnTheScreen();
    for (const name of ['Tutup', 'Foto struk', 'Favorit', '1', 'Hapus angka', 'Simpan']) {
      expect(scrolling().queryByRole('button', { name })).toBeNull();
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Pengeluaran' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Transfer' }));
    expect(scrolling().getByRole('button', { name: 'Transfer' })).toBeOnTheScreen();
  });

  it('AKSES-3: makes the menu of the types wider when a name needs more space', async () => {
    await openForm(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Pengeluaran' }));
    const menu = screen.getByLabelText('Ganti jenis catatan');
    expect(menu).toHaveStyle({ minWidth: 280, maxWidth: '90%' });
    expect(menu).not.toHaveStyle({ width: 280 });
  });

  it('AKSES-3: shows the amount above the keypad after each key', async () => {
    const { layOut, scrollTo } = placeViews(({ children }) =>
      isAmount(children) ? { top: 290, height: 145 } : undefined,
    );
    await openForm(2);
    await layOut(150);
    expect(scrollTo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: '5' }));
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 282, animated: false }));
    await fireEvent.press(screen.getByRole('button', { name: '1' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it('keeps the type in the header with the usual text size', async () => {
    await openForm(1);
    expect(scrolling().queryByRole('button', { name: 'Pengeluaran' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pengeluaran' })).toBeOnTheScreen();
  });
});
