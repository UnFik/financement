import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { useCategories } from './queries/useCategories';
import { useDeletedRecords } from './queries/useRecords';
import { useDayStart, useToday } from './useToday';

describe('useToday', () => {
  let data: TestData;
  let listeners: Set<(state: AppStateStatus) => void>;
  const changeState = (state: AppStateStatus) =>
    act(async () => listeners.forEach((listener) => listener(state)));
  const wait = (time: number) => act(async () => jest.advanceTimersByTimeAsync(time));

  beforeEach(async () => {
    jest.useFakeTimers();
    listeners = new Set();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) } as never;
    });
    data = await createTestData('2026-12-21T23:59:30+07:00');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('CAT-6, TGL-1: changes at midnight', async () => {
    const { result } = await renderHook(useToday, { wrapper: createWrapper(data) });
    data.setNow('2026-12-21T23:59:59.999+07:00');
    await wait(29_999);
    expect(result.current).toBe('2026-12-21');
    data.setNow('2026-12-22T00:00:00+07:00');
    await wait(1);
    expect(result.current).toBe('2026-12-22');
  });

  it('CAT-6, TGL-1: changes when the app comes back to the screen', async () => {
    const { result, unmount } = await renderHook(useToday, { wrapper: createWrapper(data) });
    await changeState('background');
    data.setNow('2026-12-23T08:00:00+07:00');
    expect(result.current).toBe('2026-12-21');
    await changeState('active');
    expect(result.current).toBe('2026-12-23');
    data.setTimeZone('America/New_York');
    await changeState('active');
    expect(result.current).toBe('2026-12-22');
    await unmount();
    expect(listeners.size).toBe(0);
    const now = jest.spyOn(data, 'now');
    await wait(120_000);
    expect(now).not.toHaveBeenCalled();
  });

  it('CAT-6, CAT-7: adds the categories at the start and removes old records at a new day', async () => {
    const { result } = await renderHook(
      () => {
        useDayStart();
        return { categories: useCategories().data, deleted: useDeletedRecords().data };
      },
      { wrapper: createWrapper(data) },
    );
    await waitFor(() => expect(result.current.categories?.expense).toHaveLength(9));
    const { addWallet, balanceOf, expense } = await createRecordFixtures(data);
    await addWallet('cash', 100_000);
    await saveRecord(data, expense());
    await deleteRecord(data, 'coffee');
    data.setNow('2027-01-19T08:00:00+07:00');
    await changeState('active');
    await waitFor(() => expect(result.current.deleted).toMatchObject([{ daysLeft: 1 }]));
    data.setNow('2027-01-20T08:00:00+07:00');
    await changeState('active');
    await waitFor(() => expect(result.current.deleted).toEqual([]));
    expect(await balanceOf('cash')).toEqual(rupiah(100_000));
    await saveRecord(data, expense());
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi' });
  });
});
