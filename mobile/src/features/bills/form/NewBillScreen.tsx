import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import type { LocalDate } from '@/domain/localDate';
import { partsOf } from '@/domain/localDate';
import type { StartDayHistory } from '@/domain/period';
import { InputError } from '@/domain/records/inputError';
import { useData } from '@/hooks/DataProvider';
import { useBills, useSaveBill } from '@/hooks/queries/useBills';
import { useClock } from '@/hooks/useClock';
import { useAskForReminders } from '@/hooks/useReminders';
import { useToday } from '@/hooks/useToday';
import { builtInCategoryNames, t } from '@/i18n';
import { margin } from '@/theme';
import { BillFields } from './BillFields';
import { billInput, firstDueDate, reminderOf, type BillDraft } from './billDraft';
import { FormPage } from './FormPage';

const emptyDraft = (today: LocalDate): BillDraft => ({
  name: '',
  amount: null,
  isChanging: false,
  schedule: { kind: 'monthly', day: partsOf(today).day },
  payments: null,
  budget: { type: 'new' },
  reminder: undefined,
  addsToLimit: null,
});

export function NewBillScreen() {
  const today = useToday();
  const bills = useBills();
  if (bills.error) throw bills.error;
  if (!bills.data) return <FormPage title={t('bills.add')}>{null}</FormPage>;
  return <NewBillForm today={today} history={bills.data.history} />;
}

function NewBillForm({ today, history }: { today: LocalDate; history: StartDayHistory }) {
  const router = useRouter();
  const context = useData();
  const clock = useClock();
  const [start] = useState(() => emptyDraft(today));
  const [ids] = useState(() => ({ bill: context.newId(), category: context.newId() }));
  const [draft, setDraft] = useState(start);
  const saving = useSaveBill(builtInCategoryNames);
  const askForReminders = useAskForReminders();
  const problems = saving.error instanceof InputError ? saving.error.problems : {};
  const dueDate = firstDueDate(draft.schedule, today);

  const change = (patch: Partial<BillDraft>) => {
    saving.reset();
    setDraft((before) => ({ ...before, ...patch }));
  };
  const save = () => {
    const moment = { today, isAfterNine: clock(context.now()) >= '09.00' };
    const reminder = reminderOf(draft, dueDate, moment);
    saving.send(
      { id: ids.bill, ...billInput(draft, ids.category, reminder) },
      {
        onSuccess: () => {
          askForReminders(reminder);
          router.dismissTo('/bills');
        },
      },
    );
  };

  return (
    <FormPage
      title={t('bills.add')}
      problem={saving.error instanceof InputError ? saving.error : null}
    >
      <BillFields
        draft={draft}
        start={start}
        onChange={change}
        dueDate={dueDate}
        today={today}
        history={history}
        problems={problems}
      />
      <View style={styles.buttons}>
        <Button label={t('common.save')} isBusy={saving.isPending} onPress={save} />
      </View>
      <SaveFailed error={saving.error} onRetry={save} onClose={saving.reset} />
    </FormPage>
  );
}

const styles = StyleSheet.create({
  buttons: { paddingHorizontal: margin.button },
});
