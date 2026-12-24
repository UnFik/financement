import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useAppStart, type AppStart } from '@/hooks/useAppStart';
import { createTestData } from '@/test/createTestData';
import { AppFrame } from './AppFrame';

jest.mock('@/hooks/useAppStart', () => ({ useAppStart: jest.fn() }));

type FailedStart = Extract<AppStart, { status: 'failed' }>;

const retry = jest.fn(async () => undefined);
const startNew = jest.fn(async () => undefined);

function show(start: AppStart) {
  jest.mocked(useAppStart).mockReturnValue(start);
  return render(
    <AppFrame>
      <Text>Isi app</Text>
    </AppFrame>,
  );
}
const showError = (code: FailedStart['code'], isBusy = false) =>
  show({ status: 'failed', code, isBusy, retry, startNew });
const button = (name: string) => screen.queryByRole('button', { name });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('AppFrame', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows nothing before the start is complete', async () => {
    await show({ status: 'loading' });
    expect(screen.queryByText('Isi app')).toBeNull();
  });

  it.each([
    [true, 0],
    [false, 1],
  ])(
    'AMAN-1: with encryption %s, shows %d notices about sample data',
    async (isEncrypted, count) => {
      await show({ status: 'ready', data: { context: await createTestData(), isEncrypted } });
      expect(screen.getByText('Isi app')).toBeOnTheScreen();
      expect(screen.queryAllByText(/Pakai data contoh saja/)).toHaveLength(count);
    },
  );

  it.each<[FailedStart['code'], string]>([
    ['database_unreadable', 'Data belum bisa dibuka'],
    ['database_newer', 'App perlu diperbarui'],
    ['encryption_missing', 'Datamu belum bisa dikunci'],
    ['key_store_unavailable', 'App belum bisa dibuka'],
    ['migration_failed', 'App belum bisa dibuka'],
    ['unknown', 'App belum bisa dibuka'],
  ])('shows the message for %s and no data', async (code, title) => {
    await showError(code);
    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(screen.queryByText('Isi app')).toBeNull();
    expect(button('Coba lagi')).toBeOnTheScreen();
    expect(button('Mulai baru') !== null).toBe(code === 'database_unreadable');
  });

  it('decision 62: "Coba lagi" opens the data again', async () => {
    await showError('database_unreadable');
    await press('Coba lagi');
    expect(retry).toHaveBeenCalledTimes(1);
    expect(startNew).not.toHaveBeenCalled();
  });

  it('decision 62: asks and explains before it starts with new data', async () => {
    await showError('database_unreadable');
    await press('Mulai baru');
    expect(screen.getByText(/File lamanya tetap ada di HP/)).toBeOnTheScreen();
    await press('Batal');
    expect(screen.getByText('Data belum bisa dibuka')).toBeOnTheScreen();
    expect(startNew).not.toHaveBeenCalled();
    await press('Mulai baru');
    await press('Ya, mulai baru');
    expect(startNew).toHaveBeenCalledTimes(1);
  });

  it('CAT-8: ignores a tap while it opens the data', async () => {
    await showError('database_unreadable', true);
    await press('Coba lagi');
    expect(retry).not.toHaveBeenCalled();
  });
});
