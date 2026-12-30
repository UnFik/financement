import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { SectionHeading } from '@/components/SectionHeading';
import { daysBetween } from '@/domain/localDate';
import { formatMoney, money } from '@/domain/money';
import { useRoutines } from '@/hooks/queries/useRoutines';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { ConfirmPeriodSheet } from './ConfirmPeriodSheet';
import { PeriodNotice, StoppedNotice, type PeriodResult } from './RoutineNotice';
import { RoutinePage } from './RoutinePage';
import {
  currentTerm,
  dayText,
  stoppedRoutines,
  typeLooks,
  upcomingRows,
  waitingRows,
  type WaitingRow,
} from './routineViews';

export function RoutinesScreen() {
  const router = useRouter();
  const today = useToday();
  const { data: routines, error } = useRoutines();
  const { stopped: stoppedId } = useLocalSearchParams<{ stopped?: string }>();
  const [opened, setOpened] = useState<WaitingRow>();
  const [result, setResult] = useState<PeriodResult>();
  if (error) throw error;

  const clearNotice = () => {
    setResult(undefined);
    if (stoppedId) router.setParams({ stopped: undefined });
  };
  const add = () => {
    clearNotice();
    router.navigate('/routines/new');
  };
  const open = (id: string) => {
    clearNotice();
    router.navigate({ pathname: '/routines/[id]', params: { id } });
  };
  const confirm = (row: WaitingRow) => {
    clearNotice();
    setOpened(row);
  };
  const finish = (next: PeriodResult) => {
    setOpened(undefined);
    setResult(next);
  };

  if (!routines) return <RoutinePage title={t('routines.title')}>{null}</RoutinePage>;

  const waiting = waitingRows(routines, today);
  const upcoming = upcomingRows(routines, today);
  const stopped = stoppedRoutines(routines);
  const justStopped = stopped.find(({ id }) => id === stoppedId);
  const unreceived = money(
    waiting.reduce(
      (sum, { type, period }) => sum + (type === 'income' ? period.amount.amount : 0),
      0,
    ),
  );
  const status = waiting.length
    ? t('routines.waitingCount', { count: waiting.length })
    : t('routines.nothingWaiting');
  const oldest = waiting[0];

  return (
    <RoutinePage title={t('routines.title')}>
      {result && <PeriodNotice result={result} today={today} onClose={clearNotice} />}
      {!result && justStopped && (
        <StoppedNotice routine={justStopped} today={today} onClose={clearNotice} />
      )}
      {routines.length === 0 ? (
        <EmptyState
          title={t('routines.emptyTitle')}
          text={t('routines.emptyText')}
          action={{ label: t('routines.add'), onPress: add }}
        />
      ) : (
        <>
          <Card>
            <View
              accessible
              accessibilityLabel={`${t('routines.unreceived')}, ${formatMoney(unreceived)}, ${status}`}
              style={styles.total}
            >
              <AppText variant="detailMuted" color="muted">
                {t('routines.unreceived')}
              </AppText>
              <AmountText variant="titlePage">{formatMoney(unreceived)}</AmountText>
              <AppText variant="detailCaption" color={waiting.length ? 'late' : 'muted'}>
                {status}
              </AppText>
            </View>
          </Card>
          {waiting.length > 0 && (
            <View style={styles.group}>
              <SectionHeading title={t('routines.waiting')} />
              {waiting.map((row) => (
                <ListRow
                  key={`${row.period.routineId} ${row.period.key}`}
                  {...typeLooks[row.type]}
                  title={row.period.name}
                  detail={dayText(row.period.date, today)}
                  amount={formatMoney(row.period.amount)}
                  hasArrow
                  onPress={() => confirm(row)}
                />
              ))}
            </View>
          )}
          {upcoming.length > 0 && (
            <View style={styles.group}>
              <SectionHeading title={t('routines.next')} />
              {upcoming.map(({ id, name, amount, date }) => (
                <ListRow
                  key={id}
                  icon="calendar"
                  tone="lilac"
                  title={name}
                  detail={t('routines.nextLine', {
                    date: dayText(date, today),
                    days: daysBetween(today, date),
                  })}
                  amount={formatMoney(amount)}
                  hasArrow
                  onPress={() => open(id)}
                />
              ))}
            </View>
          )}
          {stopped.length > 0 && (
            <View style={styles.group}>
              <SectionHeading title={t('routines.stopped')} />
              {stopped.map((routine) => (
                <ListRow
                  key={routine.id}
                  {...typeLooks[routine.values.type]}
                  title={currentTerm(routine).name}
                  hasArrow
                  onPress={() => open(routine.id)}
                />
              ))}
            </View>
          )}
          <AppText variant="detailCaption" color="muted" style={styles.note}>
            {t('routines.note')}
          </AppText>
          <View style={styles.buttons}>
            {oldest && (
              <Button
                label={t('routines.confirmDate', { date: dayText(oldest.period.date, today) })}
                onPress={() => confirm(oldest)}
              />
            )}
            <Button label={t('routines.add')} variant={oldest ? 'text' : 'second'} onPress={add} />
          </View>
        </>
      )}
      {opened && (
        <ConfirmPeriodSheet
          {...opened}
          onClose={() => setOpened(undefined)}
          onSkipped={() => finish({ kind: 'skipped', period: opened.period })}
          onRecorded={(amount, destination) =>
            finish({ kind: 'recorded', ...opened, amount, destination })
          }
        />
      )}
    </RoutinePage>
  );
}

const styles = StyleSheet.create({
  total: { alignItems: 'center', gap: gap.inline },
  group: { gap: gap.inline },
  note: { textAlign: 'center', paddingHorizontal: margin.button },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
