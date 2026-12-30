import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { SaveFailed } from '@/components/SaveFailed';
import type { BillRow } from '@/features/bills/billViews';
import { dayText } from '@/features/bills/billTexts';
import { formatMoney } from '@/domain/money';
import { useTakeBillSkipBack } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { longDayText } from './longDayText';

export function SkippedRow({ bill, due }: BillRow) {
  const router = useRouter();
  const today = useToday();
  const takingBack = useTakeBillSkipBack();
  const date = longDayText(due.date);
  const takeBack = () => {
    router.setParams({ key: due.key, restored: due.key });
    takingBack.send({ billId: bill.id, key: due.key });
  };
  const label = due.left
    ? t('billChange.takeBackLabel', { name: due.name, date, amount: formatMoney(due.left) })
    : t('billChange.takeBackLabelNoAmount', { name: due.name, date });

  return (
    <View>
      <ListRow
        title={dayText(due.date, today)}
        detail={t('billChange.skippedDetail')}
        icon="next"
        accessibilityLabel={t('billChange.skippedLabel', { date })}
      />
      {due.canTakeSkipBack && (
        <View style={styles.action}>
          <Button
            label={t('billChange.takeBack')}
            accessibilityLabel={label}
            variant="text"
            isCompact
            isBusy={takingBack.isPending}
            onPress={takeBack}
          />
        </View>
      )}
      <SaveFailed error={takingBack.error} onRetry={takeBack} onClose={takingBack.reset} />
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-end', gap: gap.inline, paddingHorizontal: margin.row },
});
