import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { sendReminderPlan } from '@/data/reminders/reminderSync';
import { createTestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { useWrite } from './queries/useWrite';
import { useReminderPlan } from './useReminders';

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
