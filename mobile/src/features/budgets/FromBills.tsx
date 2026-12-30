import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import { isLargeText } from '@/components/largeText';
import { Mark } from '@/components/Mark';
import { SectionHeading } from '@/components/SectionHeading';
import type { Category } from '@/data/types';
import { formatMoney, type Money } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { t } from '@/i18n';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';

export interface FromBillsRow {
  readonly category: Category;
  readonly status: string | null;
  readonly used: string | null;
  readonly limit: string;
  readonly excess: string | null;
  readonly isWaiting: boolean;
  readonly onPress: () => void;
}

export function FromBills({ total, rows }: { total: Money; rows: readonly FromBillsRow[] }) {
  if (rows.length === 0) return null;
  return (
    <View>
      <SectionHeading
        title={t('budgets.fromBills')}
        detail={t('budgets.fromBillsLimit', { amount: formatMoney(total) })}
      />
      {rows.map((row) => (
        <Row key={row.category.id} row={row} />
      ))}
    </View>
  );
}

function Row({ row }: { row: FromBillsRow }) {
  const { category, status, used, limit, excess, isWaiting, onPress } = row;
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isStacked = isLargeText(fontScale);
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const name = nameOfCategory(category);
  const archived = category.isArchived ? t('budgets.archived') : null;
  const waiting = isWaiting ? t('syncQuestions.mark') : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, waiting, status, excess, used, limit, archived]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
    >
      <IconTile name={icon} tone={categoryIconTones[icon]} />
      <View style={[styles.texts, !isStacked && styles.sideBySide]}>
        <View style={!isStacked && styles.names}>
          <AppText variant="bodyLead">{name}</AppText>
          {waiting && <Mark text={waiting} />}
          {status && (
            <AppText variant="detailCaption" color="muted">
              {status}
            </AppText>
          )}
          {excess && (
            <AppText variant="detailCaption" color="alert">
              {excess}
            </AppText>
          )}
          {archived && (
            <AppText variant="detailCaption" color="muted">
              {archived}
            </AppText>
          )}
        </View>
        <View style={!isStacked && styles.amounts}>
          {used && (
            <AmountText variant="detailValue" style={!isStacked && styles.right}>
              {used}
            </AmountText>
          )}
          <AmountText variant="detailCaption" color="muted" style={!isStacked && styles.right}>
            {limit}
          </AmountText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    paddingHorizontal: margin.row,
    paddingVertical: gap.stack,
  },
  texts: { flex: 1, gap: gap.inline },
  sideBySide: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  names: { flex: 1 },
  amounts: { flexShrink: 0, maxWidth: '60%' },
  right: { textAlign: 'right' },
});
