import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { BudgetBar } from '@/components/BudgetBar';
import { cameBackLine, isOver } from './budgetTexts';

export function CategoryCard({ budget: { category, use } }: { budget: PeriodBudget }) {
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const tone = categoryIconTones[icon];
  const isExcess = isOver(use);
  const color = isExcess ? 'alert' : 'ink';
  const status = isExcess
    ? use.percentage === null
      ? t('budgets.over')
      : t('budgets.overWithPercentage', { percentage: use.percentage })
    : t('budgets.used', { percentage: use.percentage ?? 0 });
  const title = t(isExcess ? 'budgets.excessTitle' : 'budgets.leftTitle');
  const amount = formatMoney(isExcess ? use.excess : use.left);
  const spent = cameBackLine(use) ?? t('budgets.spentOf', { amount: formatMoney(use.used) });
  const limit = t('budgets.limitOf', { amount: formatMoney(use.limit) });
  const archived = category.isArchived ? t('budgets.archived') : null;
  return (
    <Card>
      <View
        accessible
        accessibilityLabel={[
          nameOfCategory(category),
          status,
          archived,
          `${title} ${amount}`,
          `${spent} ${limit}`,
        ]
          .filter(Boolean)
          .join(', ')}
        style={styles.content}
      >
        <View style={styles.heading}>
          <IconTile name={icon} tone={tone} />
          <View style={styles.names}>
            <AppText variant="bodyLead">{nameOfCategory(category)}</AppText>
            <AppText variant="detailStrong" color={color}>
              {status}
            </AppText>
            {archived && (
              <AppText variant="detailCaption" color="muted">
                {archived}
              </AppText>
            )}
          </View>
        </View>
        <AppText variant="detailMuted" color={isExcess ? 'alert' : 'muted'}>
          {title}
        </AppText>
        <AppText variant="amountTotal" color={color} numberOfLines={1} adjustsFontSizeToFit>
          {amount}
        </AppText>
        <BudgetBar use={use} tone={tone} />
        <View style={styles.row}>
          <AppText variant="detailCaption">{spent}</AppText>
          <AppText variant="detailCaption" color="muted">
            {limit}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: gap.inline },
  heading: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  names: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: gap.inline },
});
