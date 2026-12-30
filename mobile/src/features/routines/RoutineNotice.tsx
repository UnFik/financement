import { Notice } from '@/components/Notice';
import { nameList } from '@/components/nameList';
import {
  waitingPeriods,
  type RoutineData,
  type RoutinePeriod,
  type RoutineType,
} from '@/domain/bills/routines';
import type { LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { currentTerm, dayText } from './routineViews';

export type PeriodResult =
  | { kind: 'skipped'; period: RoutinePeriod }
  | {
      kind: 'recorded';
      period: RoutinePeriod;
      type: RoutineType;
      amount: Money;
      destination: string;
    };

const close = (onClose: () => void) => ({ label: t('common.close'), onPress: onClose });

export function PeriodNotice({
  result,
  today,
  onClose,
}: {
  result: PeriodResult;
  today: LocalDate;
  onClose: () => void;
}) {
  const named = { name: result.period.name, date: dayText(result.period.date, today) };
  if (result.kind === 'skipped') {
    return (
      <Notice
        key={`skipped ${result.period.routineId} ${result.period.key}`}
        kind="success"
        title={t('routines.skippedTitle', named)}
        text={t('routines.skippedText')}
        takesFocus
        action={close(onClose)}
      />
    );
  }
  const amount = formatMoney(result.amount);
  return (
    <Notice
      key={`recorded ${result.period.routineId} ${result.period.key}`}
      kind="success"
      title={t('routines.recordedTitle', named)}
      text={
        result.type === 'transfer'
          ? t('routines.recordedTransfer', { amount, wallet: result.destination })
          : t('routines.recordedIncome', { amount })
      }
      takesFocus
      action={close(onClose)}
    />
  );
}

export const waitingDates = (routine: RoutineData, today: LocalDate) =>
  nameList(waitingPeriods(routine, today).map(({ date }) => dayText(date, today)));

export function StoppedNotice({
  routine,
  today,
  onClose,
}: {
  routine: RoutineData;
  today: LocalDate;
  onClose: () => void;
}) {
  const dates = waitingDates(routine, today);
  return (
    <Notice
      kind="success"
      title={t('routines.stoppedTitle', { name: currentTerm(routine).name })}
      text={dates ? t('routines.stoppedWaiting', { dates }) : t('routines.stoppedNothing')}
      takesFocus
      action={close(onClose)}
    />
  );
}
