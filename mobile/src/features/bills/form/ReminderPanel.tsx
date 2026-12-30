import { ChoiceSheet, type Choice } from '@/components/ChoiceSheet';
import type { ReminderDays } from '@/domain/bills/billValues';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { reminderChoices, type ReminderMoment } from '@/domain/reminders/reminderPlan';
import { formatDay, t } from '@/i18n';

interface ReminderPanelProps {
  isOpen: boolean;
  value: ReminderDays | null;
  dueDate: LocalDate;
  moment: ReminderMoment;
  isOnce: boolean;
  onSelect: (value: ReminderDays | null) => void;
  onClose: () => void;
}

const ORDER = [3, 1, null, 0, 7] as const;

export function reminderText(days: ReminderDays | null): string {
  if (days === null) return t('billForm.reminderNone');
  return days === 0 ? t('billForm.reminder0') : t('billForm.reminderBefore', { days });
}

export function ReminderPanel({
  isOpen,
  value,
  dueDate,
  moment,
  isOnce,
  onSelect,
  onClose,
}: ReminderPanelProps) {
  const dates = reminderChoices(dueDate, moment);
  const dayText = (date: LocalDate) => formatDay(partsOf(date), partsOf(moment.today), 'dayMonth');
  const choices = ORDER.map((days): Choice<string> => {
    const title = reminderText(days);
    if (days === null) {
      return { value: 'none', title, detail: t('billForm.reminderNoneDetail') };
    }
    const { remindOn, isPast } = dates.find((choice) => choice.days === days)!;
    const date = dayText(remindOn);
    if (isOnce && isPast) {
      return { value: String(days), title, disabledReason: t('billForm.reminderPassed', { date }) };
    }
    const detail =
      days === 0
        ? t('billForm.reminder0Example', { date })
        : t('billForm.reminderExample', { date, due: dayText(dueDate) });
    return { value: String(days), title, detail };
  });
  return (
    <ChoiceSheet
      isOpen={isOpen}
      title={t('billForm.reminderLabel')}
      text={t('billForm.reminderText')}
      closeLabel={t('common.close')}
      choices={choices}
      selected={value === null ? 'none' : String(value)}
      onClose={onClose}
      onSelect={(next) => onSelect(next === 'none' ? null : (Number(next) as ReminderDays))}
    />
  );
}
