import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import {
  changeRoutine,
  nextRoutineDate,
  type RoutineData,
  type RoutinePeriod,
} from '@/domain/bills/routines';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, money } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import {
  useChangeRoutine,
  useRoutines,
  useStopRoutine,
  useTakeRoutineSkipBack,
} from '@/hooks/queries/useRoutines';
import { useArchivedWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { formatDate, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { draftOf, inputOf, type RoutineDraft } from './routineDraft';
import { RoutineFailed } from './RoutineFailed';
import { RoutineFields } from './RoutineFields';
import { waitingDates } from './RoutineNotice';
import { RoutinePage } from './RoutinePage';
import { SkippedPeriods } from './SkippedPeriods';
import { currentTerm, dayText, typeLooks } from './routineViews';

export function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const { data, error } = useRoutines();
  const takingBack = useTakeRoutineSkipBack();
  const [restored, setRestored] = useState<RoutinePeriod>();
  const [tried, setTried] = useState<RoutinePeriod>();
  if (error) throw error;

  const routine = data?.find((item) => item.id === id);
  if (!routine) {
    return (
      <RoutinePage title={t('routines.title')}>
        {data && <Notice text={t('routines.errorGone')} />}
      </RoutinePage>
    );
  }

  const takeBack = (period: RoutinePeriod) => {
    setRestored(undefined);
    setTried(period);
    takingBack.send(
      { routineId: period.routineId, key: period.key },
      { onSuccess: () => setRestored(period) },
    );
  };
  const notice = restored && (
    <Notice
      key={restored.key}
      kind="success"
      title={t('routines.restoredTitle', {
        name: restored.name,
        date: dayText(restored.date, today),
      })}
      text={t('routines.restoredText')}
      accessibilityLabel={t('routines.restoredLabel', {
        name: restored.name,
        date: formatDate(partsOf(restored.date), 'dayLongMonthYear'),
        amount: formatMoney(restored.amount),
      })}
      takesFocus
      action={{ label: t('common.close'), onPress: () => setRestored(undefined) }}
    />
  );
  const skipped = (
    <>
      <SkippedPeriods
        routine={routine}
        today={today}
        isBusy={takingBack.isPending}
        onTakeBack={takeBack}
      />
      <RoutineFailed
        error={takingBack.error}
        onRetry={() => tried && takeBack(tried)}
        onClose={takingBack.reset}
      />
    </>
  );
  const Body = routine.values.stopped_on === null ? RunningRoutine : StoppedRoutine;
  return (
    <Body routine={routine} today={today} notice={notice}>
      {skipped}
    </Body>
  );
}

interface ViewProps {
  routine: RoutineData;
  today: LocalDate;
  notice: ReactNode;
  children: ReactNode;
}

function RunningRoutine({ routine, today, notice, children }: ViewProps) {
  const router = useRouter();
  const { type } = routine.values;
  const [draft, setDraft] = useState(() => draftOf(type, currentTerm(routine)));
  const [isStopping, setStopping] = useState(false);
  const changing = useChangeRoutine();
  const stopping = useStopRoutine();
  const problem = changing.error instanceof InputError ? changing.error : null;
  const next = changeRoutine(routine.values, { ...currentTerm(routine), day: draft.day }, today, 0);
  const nextDate = nextRoutineDate(next, today)!;
  const { name } = currentTerm(routine);
  const dates = waitingDates(routine, today);

  const change = (patch: Partial<RoutineDraft>) => {
    changing.reset();
    setDraft((before) => ({ ...before, ...patch }));
  };
  const save = () =>
    changing.send(
      { routineId: routine.id, ...inputOf(draft, null) },
      { onSuccess: () => router.dismissTo('/routines') },
    );
  const stop = () =>
    stopping.send(routine.id, {
      onSuccess: () => router.dismissTo({ pathname: '/routines', params: { stopped: routine.id } }),
      onError: () => setStopping(false),
    });

  return (
    <RoutinePage title={t('routines.change')} problem={problem}>
      {notice}
      <RoutineFields
        draft={draft}
        onChange={change}
        nextDate={nextDate}
        problems={problem?.problems ?? {}}
        isEdit
      />
      {children}
      <View style={styles.buttons}>
        <Button label={t('routines.save')} isBusy={changing.isPending} onPress={save} />
        <Button label={t('routines.stop')} variant="text" onPress={() => setStopping(true)} />
      </View>
      <ConfirmSheet
        isOpen={isStopping}
        icon="stop"
        question={t('routines.stopQuestion', { name })}
        effect={dates ? t('routines.stopEffect', { dates }) : t('routines.stopEffectNothing')}
        confirmLabel={t('routines.stop')}
        cancelLabel={t('common.back')}
        isDanger
        isBusy={stopping.isPending}
        onConfirm={stop}
        onCancel={() => setStopping(false)}
      />
      <RoutineFailed error={changing.error} onRetry={save} onClose={changing.reset} />
      <RoutineFailed error={stopping.error} onRetry={stop} onClose={stopping.reset} />
    </RoutinePage>
  );
}

function StoppedRoutine({ routine, notice, children }: ViewProps) {
  const { data: active = [] } = useWallets();
  const { data: archived = [] } = useArchivedWallets();
  const term = currentTerm(routine);
  const walletName = (id: string | null) =>
    [...active, ...archived].find((wallet) => wallet.id === id)?.name ?? '';
  const isTransfer = routine.values.type === 'transfer';

  return (
    <RoutinePage title={term.name}>
      {notice}
      <ListRow
        {...typeLooks[routine.values.type]}
        title={term.name}
        detail={t('routines.stoppedStatus')}
        amount={formatMoney(money(term.amount))}
      />
      <View>
        <ListRow title={t('routines.next')} detail={t('routines.noMore')} />
        <ListRow title={t('routines.schedule')} detail={t('routines.stopped')} />
        <ListRow
          title={t(isTransfer ? 'routines.from' : 'routines.wallet')}
          detail={walletName(term.wallet_id)}
        />
        {isTransfer && <ListRow title={t('routines.to')} detail={walletName(term.to_wallet_id)} />}
      </View>
      {children}
    </RoutinePage>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
