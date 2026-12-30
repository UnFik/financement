import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { isLargeText } from '@/components/largeText';
import { isCalendarMonth, periodLabel } from '@/components/periodNames';
import { formatMoney, money, negateMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';

interface MonthSummaryProps {
  balance: Money;
  totals?: { readonly moneyIn: Money; readonly moneyOut: Money };
  period?: Period;
  onPress: () => void;
}

export function MonthSummary({ balance, totals, period, onPress }: MonthSummaryProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isStacked = isLargeText(fontScale);
  const isBelowZero = totals !== undefined && totals.moneyOut.amount < 0;
  const cameBack = isBelowZero
    ? t('home.cameBack', { amount: formatMoney(negateMoney(totals.moneyOut)) })
    : null;
  const parts = totals
    ? ([
        [t('home.moneyIn'), formatMoney(totals.moneyIn)],
        [t('home.moneyOut'), formatMoney(isBelowZero ? money(0) : totals.moneyOut)],
      ] as const)
    : [];
  const shownBalance = formatMoney(balance);
  const dates = totals && period && !isCalendarMonth(period) ? periodLabel(period) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        [t('home.balance'), shownBalance].join(' '),
        ...(dates ? [dates] : []),
        ...parts.map((texts) => texts.join(' ')),
        ...(cameBack ? [cameBack] : []),
      ].join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        !isStacked && styles.sideBySide,
        { backgroundColor: colors[pressed ? 'key' : 'surface'] },
      ]}
    >
      <View style={!isStacked && styles.part}>
        <AppText variant="detailMuted" color="muted">
          {t('home.balance')}
        </AppText>
        <AppText
          variant={totals ? 'titleSection' : 'amountTotal'}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {shownBalance}
        </AppText>
      </View>
      {parts.length > 0 && (
        <View
          style={[
            styles.totals,
            !isStacked && styles.part,
            !isStacked && [styles.line, { borderLeftColor: colors.line }],
          ]}
        >
          {dates && (
            <AppText variant="detailMuted" color="muted">
              {dates}
            </AppText>
          )}
          {parts.map(([label, amount]) => (
            <View key={label} style={styles.total}>
              <AppText variant="detailMuted" color="muted">
                {label}
              </AppText>
              <AppText
                variant="detailStrong"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.amount}
              >
                {amount}
              </AppText>
            </View>
          ))}
          {cameBack && (
            <AppText variant="detailMuted" color="muted" style={styles.cameBack}>
              {cameBack}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget,
    gap: inset.row,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: margin.card,
  },
  sideBySide: { flexDirection: 'row', alignItems: 'center' },
  part: { flex: 1 },
  totals: { gap: gap.inline },
  line: { borderLeftWidth: 1, paddingLeft: inset.row },
  total: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  amount: { flex: 1, textAlign: 'right' },
  cameBack: { textAlign: 'right' },
});
