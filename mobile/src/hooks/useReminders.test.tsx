import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, PermissionsAndroid, type AppStateStatus } from 'react-native';
import { listBills, saveBill } from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { sendReminderPlan } from '@/data/reminders/reminderSync';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { useWrite } from './queries/useWrite';
import {
  useAskForReminders,
  useReminderPlan,
  useReminderSettings,
  useSaveReminderSettings,
} from './useReminders';

const mockPhone = { isAllowed: false };

jest.mock('@/data/reminders/nativeModule', () => ({
  isAvailable: true,
  isAllowed: async () => mockPhone.isAllowed,
}));
jest.mock('@/data/reminders/reminderSync', () => ({
  sendReminderPlan: jest.fn(async () => undefined),
}));

const send = jest.mocked(sendReminderPlan);

it('sends the plan at the start, after a write and when the app comes to the front', async () => {
  const listeners = new Set<(state: AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) } as never;
  });
  const data = await createTestData();
  const { result } = await renderHook(
    () => {
      useReminderPlan();
      return useWrite<void, void>(async () => undefined);
    },
    { wrapper: createWrapper(data) },
  );
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(send).toHaveBeenLastCalledWith(data, {
    title: 'Pengingat tagihan',
    body: 'Ada tagihan yang akan jatuh tempo.',
    channel: 'Tagihan',
  });

  await act(async () => result.current.mutate());
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));

  await act(async () => listeners.forEach((listener) => listener('active')));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(3));
});

it('TAG-9: asks one time, only for a bill with a reminder, and a refusal changes no bill', async () => {
  const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('denied');
  const data = await createTestData();
  await saveBill(
    data,
    {
      id: 'internet',
      name: 'Internet',
      isChanging: false,
      amount: rupiah(350_000),
      budget: { type: 'none' },
      addsToLimit: false,
      reminder: 3,
      schedule: { kind: 'monthly', day: 25 },
      payments: null,
    },
    builtInIcons,
  );
  const bills = await listBills(data);
  const { result } = await renderHook(
    () => ({ ask: useAskForReminders(), settings: useReminderSettings().data }),
    { wrapper: createWrapper(data) },
  );

  await act(async () => result.current.ask(null));
  expect(request).not.toHaveBeenCalled();

  await act(async () => result.current.ask(3));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS'),
  );
  await act(async () => result.current.ask(3));
  expect(request).toHaveBeenCalledTimes(1);

  await waitFor(() =>
    expect(result.current.settings).toEqual({ isAvailable: true, isOn: true, isAllowed: false }),
  );
  await expect(listBills(data)).resolves.toEqual(bills);
});

it('keeps the switch "Tagihan" and reads the permission again when the app opens', async () => {
  const listeners = new Set<(state: AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) } as never;
  });
  const data = await createTestData();
  const { result } = await renderHook(
    () => ({ save: useSaveReminderSettings(), settings: useReminderSettings().data }),
    { wrapper: createWrapper(data) },
  );

  await act(async () => result.current.save.send(false));
  await waitFor(() => expect(result.current.settings?.isOn).toBe(false));

  mockPhone.isAllowed = true;
  await act(async () => listeners.forEach((listener) => listener('active')));
  await waitFor(() => expect(result.current.settings?.isAllowed).toBe(true));
});
