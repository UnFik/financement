import { fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { PermissionsAndroid } from 'react-native';
import { createTestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { resetWindow, setWindow } from '@/test/setWindow';
import { PrivacyScreen } from './PrivacyScreen';
import { WelcomeScreen } from './WelcomeScreen';

const show = async (initialUrl: string) =>
  renderRouter(
    {
      'onboarding/index': WelcomeScreen,
      'onboarding/privacy': PrivacyScreen,
      'onboarding/wallet': () => null,
      'onboarding/later/[part]': () => null,
      'account/sign-in': () => null,
    },
    { initialUrl, wrapper: createWrapper(await createTestData()) },
  );
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('Introduction, pages 1 and 2', () => {
  it('UMUM-2: page 1 says what the app does and "Mulai" opens page 2', async () => {
    await show('/onboarding');
    expect(screen.getByRole('header', { name: 'Catat uang, tahu sisanya.' })).toBeOnTheScreen();
    expect(screen.getByText('Catat dalam beberapa detik')).toBeOnTheScreen();
    expect(screen.getByText('Pantau anggaran dan tagihan')).toBeOnTheScreen();
    expect(screen.getByText('Bisa dipakai tanpa internet')).toBeOnTheScreen();
    expect(screen.getByLabelText('Langkah 1 dari 3')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kembali' })).toBeNull();
    await press('Mulai');
    expect(screen).toHavePathname('/onboarding/privacy');
  });

  it('UMUM-2: page 2 says where the data is and warns about a loss without an account', async () => {
    await show('/onboarding/privacy');
    expect(screen.getByRole('header', { name: 'Datamu disimpan di HP ini' })).toBeOnTheScreen();
    expect(screen.getByText('Tidak perlu akun untuk mulai')).toBeOnTheScreen();
    expect(screen.getByText('Tidak dijual dan tidak untuk iklan')).toBeOnTheScreen();
    expect(
      await screen.findByText(
        'Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Langkah 2 dari 3')).toBeOnTheScreen();
    await press('Lanjut');
    expect(screen).toHavePathname('/onboarding/wallet');
  });

  it('UMUM-7: the entrances of the account and of a later part open their page', async () => {
    await show('/onboarding');
    await press('Sudah punya akun? Masuk');
    expect(screen).toHavePathname('/account/sign-in');
    await testRouter.push('/onboarding/privacy');
    await press('Tentang data');
    expect(screen).toHavePathname('/onboarding/later/dataInfo');
  });

  it('UMUM-2: "Kembali" goes from page 2 to page 1', async () => {
    await show('/onboarding');
    await press('Mulai');
    await press('Kembali');
    expect(screen).toHavePathname('/onboarding');
  });

  it('UMUM-2: no page asks for a permission of the phone', async () => {
    const request = jest.spyOn(PermissionsAndroid, 'request');
    const requestMultiple = jest.spyOn(PermissionsAndroid, 'requestMultiple');
    await show('/onboarding');
    await press('Mulai');
    await press('Lanjut');
    expect(request).not.toHaveBeenCalled();
    expect(requestMultiple).not.toHaveBeenCalled();
  });
});

describe('the top of the introduction', () => {
  afterEach(resetWindow);

  const skipBesideProgress = () =>
    within(screen.getByLabelText('Langkah 2 dari 3').parent!).queryByRole('button', {
      name: 'Lewati',
    });

  it('AKSES-3: puts the progress on its own line with large text, so "Lewati" has space', async () => {
    await setWindow({ width: 360, height: 640, fontScale: 2 });
    await show('/onboarding/privacy');
    expect(skipBesideProgress()).toBeNull();
    expect(screen.getByRole('button', { name: 'Lewati' })).toBeOnTheScreen();
  });

  it('keeps the progress beside "Lewati" with the usual text size', async () => {
    await setWindow({ width: 360, height: 640, fontScale: 1 });
    await show('/onboarding/privacy');
    expect(skipBesideProgress()).toBeOnTheScreen();
  });
});
