import { act, renderHook, waitFor } from '@testing-library/react-native';
import { hideAsync } from 'expo-splash-screen';
import { openData, startNewData, type OpenedData } from '@/data/openData';
import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { createTestData } from '@/test/createTestData';
import { introductionKey } from './queries/useIntroduction';
import { useAppStart, type AppStart } from './useAppStart';

let mockFonts: [boolean, Error | null] = [true, null];

jest.mock('@/data/openData', () => ({ openData: jest.fn(), startNewData: jest.fn() }));
jest.mock('./queryClient', () => {
  const { createQueryClient } = jest.requireActual('./queryClient');
  return { createQueryClient: () => createQueryClient(Infinity) };
});
jest.mock('expo-font', () => ({ useFonts: () => mockFonts }));
jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(async () => undefined),
  preventAutoHideAsync: jest.fn(async () => true),
}));

const open = jest.mocked(openData);
const startNew = jest.mocked(startNewData);
const createData = async (): Promise<OpenedData> => ({
  context: await createTestData(),
  isEncrypted: true,
});

function failed(start: AppStart) {
  if (start.status !== 'failed') throw new Error(`The status is ${start.status}.`);
  return start;
}

async function startWithError(code: DomainErrorCode) {
  open.mockRejectedValue(new DomainError(code));
  const { result } = await renderHook(useAppStart);
  await waitFor(() => expect(result.current).toMatchObject({ status: 'failed', code }));
  return result;
}

describe('useAppStart', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFonts = [true, null];
  });

  it('opens the data one time and then hides the splash screen', async () => {
    open.mockResolvedValue(await createData());
    const { result, rerender } = await renderHook(useAppStart);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await rerender({});
    expect(open).toHaveBeenCalledTimes(1);
    expect(hideAsync).toHaveBeenCalledTimes(1);
  });

  it('UMUM-2: knows the state of the introduction before the first page', async () => {
    open.mockResolvedValue(await createData());
    const { result } = await renderHook(useAppStart);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    if (result.current.status !== 'ready') return;
    expect(result.current.data.client.getQueryData(introductionKey)).toEqual({
      isComplete: false,
      showsDataWarning: false,
    });
  });

  it('closes the data when the first read fails', async () => {
    const data = await createData();
    await data.context.database.write((sql) => sql.run('DROP TABLE settings'));
    open.mockResolvedValue(data);
    const { result } = await renderHook(useAppStart);
    await waitFor(() =>
      expect(result.current).toMatchObject({ status: 'failed', code: 'unknown' }),
    );
    await expect(data.context.database.all('SELECT 1')).rejects.toThrow('not open');
  });

  it('keeps the splash screen until the fonts are ready', async () => {
    mockFonts = [false, null];
    open.mockResolvedValue(await createData());
    const { result, rerender } = await renderHook(useAppStart);
    expect(result.current.status).toBe('loading');
    expect(hideAsync).not.toHaveBeenCalled();
    mockFonts = [false, new Error('font')];
    await rerender({});
    expect(result.current.status).toBe('ready');
    expect(hideAsync).toHaveBeenCalledTimes(1);
  });

  it('decision 62: opens the same data again', async () => {
    const result = await startWithError('database_unreadable');
    open.mockResolvedValue(await createData());
    await act(() => failed(result.current).retry());
    expect(result.current.status).toBe('ready');
    expect(startNew).not.toHaveBeenCalled();
  });

  it('decision 62: starts with new data', async () => {
    const result = await startWithError('database_unreadable');
    startNew.mockResolvedValue(await createData());
    await act(() => failed(result.current).startNew());
    expect(result.current.status).toBe('ready');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('keeps the error when the second try fails, and permits a third try', async () => {
    const result = await startWithError('database_unreadable');
    open.mockRejectedValue(new Error('disk'));
    await act(() => failed(result.current).retry());
    expect(result.current).toMatchObject({ status: 'failed', code: 'unknown', isBusy: false });
  });

  it('closes data that opens after the app is gone', async () => {
    const data = await createData();
    let finish: (data: OpenedData) => void = () => undefined;
    open.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { unmount } = await renderHook(useAppStart);
    await unmount();
    finish(data);
    await waitFor(() => expect(data.context.database.all('SELECT 1')).rejects.toThrow('not open'));
  });
});
