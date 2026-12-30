import { requireOptionalNativeModule } from 'expo';

export type PlannedReminder = { id: string; remindOn: string; dueOn: string };

export type ReminderTexts = { title: string; body: string; channel: string };

type NativeReminders = {
  setPlan: (reminders: readonly PlannedReminder[], texts: ReminderTexts) => Promise<void>;
  plannedIds: () => Promise<string[]>;
  isAllowed: () => Promise<boolean>;
};

const native = requireOptionalNativeModule<NativeReminders>('Reminders');

export const isAvailable = native !== null;

export async function setPlan(reminders: readonly PlannedReminder[], texts: ReminderTexts) {
  await native?.setPlan(reminders, texts);
}

export async function plannedIds(): Promise<string[]> {
  return (await native?.plannedIds()) ?? [];
}

export async function isAllowed(): Promise<boolean> {
  return (await native?.isAllowed()) ?? false;
}
