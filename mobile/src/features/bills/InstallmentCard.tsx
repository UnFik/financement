import { StyleSheet, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import type { LocalDate } from '@/domain/localDate';
import { t } from '@/i18n';
import { gap, radius, useTheme } from '@/theme';
import {
  amountText,
  countsText,
  installmentLines,
  lateText,
  titleText,
  type Installment,
} from './installmentViews';

const MOST_SEPARATE_PARTS = 36;

function Progress({ total, counts }: Installment) {
  const { colors } = useTheme();
  const isSplit = total <= MOST_SEPARATE_PARTS;
  const parts = [
    { fill: colors.positive, size: counts.paid },
    { fill: colors.muted, size: counts.partly },
    { fill: colors.track, size: counts.open },
  ].flatMap(({ fill, size }, index) =>
    isSplit
      ? Array.from({ length: size }, (_, part) => ({ key: `${index}-${part}`, fill, size: 1 }))
      : [{ key: `${index}`, fill, size }],
  );
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.progress, isSplit && styles.split]}
    >
      {parts.map(({ key, fill, size }) => (
        <View key={key} style={[styles.part, { flexGrow: size, backgroundColor: fill }]} />
      ))}
    </View>
  );
}

export function InstallmentCard({
  installment,
  today,
}: {
  readonly installment: Installment;
  readonly today: LocalDate;
}) {
  const title = titleText(installment);
  const amount = amountText(installment, today);
  const late = lateText(installment, today);
  const counts = countsText(installment);
  const estimate = installment.shown.isEstimate && !late ? t('bills.estimate') : undefined;
  return (
    <Card>
      <View
        accessible
        accessibilityLabel={[title, amount, estimate, late].filter(Boolean).join(', ')}
        style={styles.head}
      >
        <AppText variant="detailMuted" color="muted">
          {title}
        </AppText>
        <AmountText variant="titlePage">{amount}</AmountText>
        {estimate && (
          <AppText variant="detailMuted" color="muted">
            {estimate}
          </AppText>
        )}
        {late && (
          <AppText variant="detailStrong" color="late">
            {late}
          </AppText>
        )}
      </View>
      <Progress {...installment} />
      <AppText variant="detailMuted" color="muted">
        {counts}
      </AppText>
      {installmentLines(installment, today).map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}, ${value}`} style={styles.line}>
          <AppText variant="detailMuted" color="muted">
            {label}
          </AppText>
          <AppText variant="bodyLabel" style={styles.value}>
            {value}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { gap: gap.inline },
  progress: { flexDirection: 'row', height: 12, borderRadius: radius.tile, overflow: 'hidden' },
  split: { columnGap: 2 },
  part: { flexBasis: 0, borderRadius: 4 },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: gap.stack,
  },
  value: { flexGrow: 1, textAlign: 'right' },
});
