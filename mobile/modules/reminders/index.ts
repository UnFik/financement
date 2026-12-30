import { requireOptionalNativeModule } from 'expo';

export type PlannedReminder = { id: string; remindOn: string; dueOn: string };

export type ReminderTexts = { title: string; body: string; channel: string };

type NativeReminders = {
  setPlan: (reminders: PlannedReminder[], texts: ReminderTexts) => Promise<void>;
};

const native = requireOptionalNativeModule<NativeReminders>('Reminders');

export const isAvailable = native !== null;

export async function setPlan(reminders: PlannedReminder[], texts: ReminderTexts) {
  await native?.setPlan(reminders, texts);
}
