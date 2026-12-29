import { StyleSheet, View } from 'react-native';
import { periodLabel } from '@/components/periodNames';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import type { Period } from '@/domain/period';
import { t } from '@/i18n';
import { gap, touchTarget } from '@/theme';

interface PeriodSwitchProps {
  period: Period;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function PeriodSwitch({ period, canGoNext, onPrevious, onNext }: PeriodSwitchProps) {
  return (
    <View style={styles.row}>
      <IconButton icon="back" label={t('budgets.previous')} color="muted" onPress={onPrevious} />
      <AppText variant="detailMuted" color="muted" style={styles.label}>
        {periodLabel(period)}
      </AppText>
      <View style={styles.side}>
        {canGoNext && (
          <IconButton icon="forward" label={t('budgets.next')} color="muted" onPress={onNext} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: gap.inline },
  label: { flexShrink: 1, minWidth: 140, textAlign: 'center' },
  side: { width: touchTarget },
});
