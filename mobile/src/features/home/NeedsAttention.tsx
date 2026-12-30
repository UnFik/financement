import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { BudgetBar } from '@/components/BudgetBar';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import { SectionHeading } from '@/components/SectionHeading';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { budgetsThatNeedAction } from '@/domain/bills/billLimits';
import { daysBetween, partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { formatDay, t } from '@/i18n';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';
import { isLargeText } from '@/components/largeText';
import { BillDueRow } from './BillDueRow';
import type { HomeDue } from './homeBills';

interface NeedsAttentionProps {
  late: readonly HomeDue[];
  today: LocalDate;
}

export function NeedsAttention({ late, today }: NeedsAttentionProps) {
  const router = useRouter();
  const { data, error } = usePeriodBudgets();
  if (error) throw error;

  const budgets = data?.budgets ?? [];
  const rows = budgetsThatNeedAction(budgets.map(({ rule }) => rule)).map(({ categoryId }) =>
    budgets.find(({ category }) => category.id === categoryId)!,
  );
  const count = late.length + rows.length;
  if (count === 0) return null;
  const lateLine = ({ due }: HomeDue) =>
    t('home.lateLine', {
      days: daysBetween(due.date, today),
      date: formatDay(partsOf(due.date), partsOf(today), 'dayMonth'),
    });
  return (
    <View>
      <SectionHeading
        title={t('home.needsAttention')}
        detail={String(count)}
        onPress={() => router.navigate(rows.length > 0 ? '/budgets' : '/bills')}
      />
      {late.map((item) => (
        <BillDueRow
          key={`${item.billId} ${item.due.key}`}
          item={item}
          detail={lateLine(item)}
          isLate
        />
      ))}
      {rows.map((budget) => (
        <AttentionRow
          key={budget.category.id}
          budget={budget}
          onPress={() => {
            if (budget.use.level !== 'reached') return router.navigate('/budgets');
            router.navigate({
              pathname: '/budgets/[categoryId]',
              params: { categoryId: budget.category.id },
            });
          }}
        />
      ))}
    </View>
  );
}

function AttentionRow({ budget, onPress }: { budget: PeriodBudget; onPress: () => void }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { category, use } = budget;
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const name = nameOfCategory(category);
  const isOver = use.excess.amount > 0;
  const amount = isOver
    ? t('budgets.excess', { amount: formatMoney(use.excess) })
    : t('budgets.left', { amount: formatMoney(use.left) });
  const used =
    use.percentage === null
      ? t('budgets.over')
      : t(isOver ? 'home.overUsed' : 'home.percentUsed', { percentage: use.percentage });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, amount, used].join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
    >
      <IconTile name={icon} tone={categoryIconTones[icon]} />
      <View style={styles.texts}>
        <View style={!isLargeText(fontScale) && styles.line}>
          <AppText variant="bodyLead" style={styles.name}>
            {name}
          </AppText>
          <AmountText variant="detailStrong" color={isOver ? 'alert' : 'muted'}>
            {amount}
          </AmountText>
        </View>
        <BudgetBar use={use} tone={categoryIconTones[icon]} />
        <AppText variant="detailCaption" color={isOver ? 'alert' : 'muted'}>
          {used}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: gap.stack,
    borderRadius: radius.card,
    paddingHorizontal: margin.row,
    paddingVertical: gap.inline,
  },
  texts: { flex: 1, gap: gap.inline },
  line: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  name: { flexGrow: 1, flexShrink: 1 },
});
