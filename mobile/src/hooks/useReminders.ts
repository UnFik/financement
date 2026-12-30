import { useQuery } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { AppState, PermissionsAndroid } from 'react-native';
import type { DataContext } from '@/data/context';
import {
  getReminderSettings,
  setBillReminders,
  takeFirstQuestion,
} from '@/data/reminders/reminderSettings';
import { sendReminderPlan } from '@/data/reminders/reminderSync';
import type { ReminderDays } from '@/domain/bills/billValues';
import { t } from '@/i18n';
import { useData } from './DataProvider';
import { useRead } from './queries/useRead';
import { useSend } from './queries/useSend';
import { useWrite } from './queries/useWrite';
import { useToday } from './useToday';

function useOnActive(run: () => void) {
  const onActive = useEffectEvent(run);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') onActive();
    });
    return () => subscription.remove();
  }, []);
}

export function useReminderPlan(): void {
  const context = useData();
  const today = useToday();
  const { refetch } = useQuery({
    queryKey: ['reminderPlan', today],
    queryFn: async () => {
      await sendReminderPlan(context, {
        title: t('reminders.title'),
        body: t('reminders.text'),
        channel: t('reminders.channel'),
      });
      return null;
    },
  });
  useOnActive(() => void refetch());
}

export function useReminderSettings() {
  const query = useRead(['reminderSettings'], getReminderSettings);
  useOnActive(() => void query.refetch());
  return query;
}

export function useAreRemindersBlocked(): boolean {
  const { data, error } = useReminderSettings();
  if (error) throw error;
  return data !== undefined && data.isAvailable && !data.isAllowed;
}

export function useSaveReminderSettings() {
  const context = useData();
  return useSend((isOn: boolean) => setBillReminders(context, isOn));
}

async function askOnce(context: DataContext, reminder: ReminderDays | null): Promise<void> {
  if (!(await takeFirstQuestion(context, reminder))) return;
  await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS!);
}

export function useAskForReminders(): (reminder: ReminderDays | null) => void {
  return useWrite(askOnce).mutate;
}
