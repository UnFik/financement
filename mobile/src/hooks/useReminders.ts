import { useQuery } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { sendReminderPlan } from '@/data/reminders/reminderSync';
import { t } from '@/i18n';
import { useData } from './DataProvider';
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
