import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { SaveFailed } from '@/components/SaveFailed';
import type { BillData } from '@/domain/bills/billDues';
import type { MonthKey } from '@/domain/bills/billValues';
import type { LocalDate } from '@/domain/localDate';
import type { StartDayHistory } from '@/domain/period';
import { amountProblem } from '@/domain/records/entryAmount';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { nameProblem } from '@/domain/records/names';
import { dayText } from '@/features/bills/billTexts';
import { BillFields } from '@/features/bills/form/BillFields';
import { billInput, firstDueDate, type BillDraft } from '@/features/bills/form/billDraft';
import { FormPage } from '@/features/bills/form/FormPage';
import { useData } from '@/hooks/DataProvider';
import { useBills, useChangeBill, useChangeBillDue, useStopBill } from '@/hooks/queries/useBills';
import { useAskForReminders } from '@/hooks/useReminders';
import { useToday } from '@/hooks/useToday';
import { builtInCategoryNames, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { changesLaterDates, dueChange, editedBill } from './editedBill';
import { ScopeSheet } from './ScopeSheet';

type Scope = 'thisPeriod' | 'andLater';

function problemsOf({ name, amount, isChanging }: BillDraft): InputError | null {
  const problems: InputProblems = {};
  const named = nameProblem(name);
  if (named) problems.name = named;
  const valued = isChanging ? undefined : amount ? amountProblem(amount) : 'not_positive';
  if (valued) problems.amount = valued;
  return named || valued ? new InputError(problems) : null;
}

export function EditBillScreen() {
  const today = useToday();
  const { id, key } = useLocalSearchParams<{ id: string; key?: MonthKey }>();
  const bills = useBills();
  if (bills.error) throw bills.error;
  const bill = bills.data?.bills.find((item) => item.id === id);
  if (!bill) return <FormPage title={t('bills.change')}>{null}</FormPage>;
  return <EditForm bill={bill} dueKey={key} today={today} history={bills.data!.history} />;
}

interface EditFormProps {
  bill: BillData;
  dueKey: MonthKey | undefined;
  today: LocalDate;
  history: StartDayHistory;
}

function EditForm({ bill, dueKey, today, history }: EditFormProps) {
  const router = useRouter();
  const context = useData();
  const [edited] = useState(() => editedBill(bill, dueKey, today));
  const [newCategoryId] = useState(() => context.newId());
  const [draft, setDraft] = useState(edited.start);
  const [checked, setChecked] = useState<InputError | null>(null);
  const [isChoosing, setChoosing] = useState(false);
  const [isStopping, setStopping] = useState(false);
  const [scope, setScope] = useState<Scope>('andLater');
  const changing = useChangeBill(builtInCategoryNames);
  const changingDue = useChangeBillDue(builtInCategoryNames);
  const stopping = useStopBill();
  const askForReminders = useAskForReminders();

  const { due, start } = edited;
  const isOnce = start.schedule.kind === 'once';
  const failed = scope === 'thisPeriod' ? changingDue : changing;
  const problem = checked ?? (failed.error instanceof InputError ? failed.error : null);
  const isSaving = changing.isPending || changingDue.isPending;
  const isUnchangedSchedule = draft.schedule === start.schedule;
  const dueDate = isUnchangedSchedule ? edited.waitingDate : firstDueDate(draft.schedule, today);

  const change = (patch: Partial<BillDraft>) => {
    changing.reset();
    changingDue.reset();
    setChecked(null);
    setDraft((before) => ({ ...before, ...patch }));
  };
  const options = {
    onSuccess: () => {
      askForReminders(draft.reminder ?? null);
      setChoosing(false);
      router.back();
    },
    onError: () => setChoosing(false),
  };
  const save = (next: Scope) => {
    setScope(next);
    if (next === 'thisPeriod') {
      changingDue.send(dueChange(bill.id, edited, draft, newCategoryId), options);
      return;
    }
    const input = billInput(draft, newCategoryId, draft.reminder ?? null);
    changing.send({ billId: bill.id, key: due.key, ...input }, options);
  };
  const proceed = () => {
    const found = problemsOf(draft);
    setChecked(found);
    if (found) return;
    if (isOnce) save('andLater');
    else setChoosing(true);
  };
  const stop = () =>
    stopping.send(bill.id, {
      onSuccess: () => {
        setStopping(false);
        router.back();
      },
      onError: () => setStopping(false),
    });

  return (
    <FormPage title={t('bills.change')} problem={problem}>
      <BillFields
        draft={draft}
        start={start}
        onChange={change}
        dueDate={dueDate}
        today={today}
        history={history}
        problems={problem?.problems ?? {}}
        smallestPayments={edited.smallestPayments}
        lastAmount={start.amount ?? undefined}
        isEdit
      />
      <View style={styles.buttons}>
        <Button
          label={t(isOnce ? 'common.save' : 'billChange.next')}
          isBusy={isOnce && isSaving}
          onPress={proceed}
        />
        <Button label={t('billChange.stop')} variant="text" onPress={() => setStopping(true)} />
      </View>
      <ScopeSheet
        isOpen={isChoosing}
        name={due.name}
        date={dayText(due.date, today)}
        offersThisPeriod={!changesLaterDates(start, draft)}
        isBusy={isSaving}
        onThisPeriod={() => save('thisPeriod')}
        onAndLater={() => save('andLater')}
        onClose={() => setChoosing(false)}
      />
      <ConfirmSheet
        isOpen={isStopping}
        icon="stop"
        question={t('billChange.stopQuestion', { name: due.name })}
        effect={t('billChange.stopEffect')}
        confirmLabel={t('billChange.stop')}
        cancelLabel={t('common.back')}
        isDanger
        isBusy={stopping.isPending}
        onConfirm={stop}
        onCancel={() => setStopping(false)}
      />
      <SaveFailed error={failed.error} onRetry={() => save(scope)} onClose={failed.reset} />
      <SaveFailed error={stopping.error} onRetry={stop} onClose={stopping.reset} />
    </FormPage>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
