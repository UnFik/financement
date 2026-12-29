import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { ListRow } from '@/components/ListRow';
import { partsOf } from '@/domain/localDate';
import { useThresholdStates } from '@/hooks/queries/useBudgets';
import { formatDate, t, type TextKey } from '@/i18n';
import { margin } from '@/theme';

type Threshold = NonNullable<ReturnType<typeof useThresholdStates>['data']>['near'];

type Reason = Extract<Threshold, { status: 'not_sent' }>['reason'];

const reasons = {
  same_record: 'budgets.reasonSameRecord',
  limit_moved: 'budgets.reasonLimitMoved',
  limit_changed: 'budgets.reasonLimitChanged',
  limit_added: 'budgets.reasonLimitAdded',
  limit_copied: 'budgets.reasonLimitCopied',
} as const satisfies Record<Reason, TextKey>;

function rowOf(threshold: Threshold) {
  if (threshold.status === 'given') {
    return {
      icon: 'bell',
      tone: 'lilac',
      detail: threshold.on
        ? t('budgets.thresholdGivenOn', { date: formatDate(partsOf(threshold.on), 'dayMonth') })
        : undefined,
      state: t('budgets.thresholdGiven'),
    } as const;
  }
  if (threshold.status === 'not_sent') {
    return {
      icon: 'bellOff',
      tone: 'orange',
      detail: t(reasons[threshold.reason]),
      state: t('budgets.thresholdNotShown'),
    } as const;
  }
  return {
    icon: 'clock',
    tone: 'orange',
    detail: t('budgets.thresholdNotYet'),
    state: t('budgets.thresholdWaiting'),
  } as const;
}

export function ThresholdList({ categoryId }: { categoryId: string }) {
  const { data, error } = useThresholdStates(categoryId);
  if (error) throw error;
  if (!data) return null;

  const rows = [
    { title: t('budgets.thresholdNear'), ...rowOf(data.near) },
    { title: t('budgets.thresholdReached'), ...rowOf(data.reached) },
  ];
  return (
    <View>
      <AppText variant="bodyLabel" accessibilityRole="header" style={styles.text}>
        {t('budgets.thresholdTitle')}
      </AppText>
      {rows.map(({ title, icon, tone, detail, state }) => (
        <ListRow key={title} icon={icon} tone={tone} title={title} detail={detail} amount={state} />
      ))}
      <AppText variant="detailMuted" style={styles.text}>
        {t('budgets.thresholdOnce')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { paddingHorizontal: margin.row },
});
