import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { formatMoney } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { usePeriodBudgets, usePeriodMoves } from '@/hooks/queries/useBudgets';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';

type PeriodBudget = NonNullable<ReturnType<typeof usePeriodBudgets>['data']>['budgets'][number];

interface MoveNotesProps {
  budgets: readonly PeriodBudget[];
  period: Period;
}

export function MoveNotes({ budgets, period }: MoveNotesProps) {
  const { data, error } = usePeriodMoves(period.start);
  if (error) throw error;

  const lines = (data ?? []).flatMap(({ id, amount, sourceCategoryId }) => {
    const source = budgets.find(({ category }) => category.id === sourceCategoryId);
    if (!source) return [];
    const name = nameOfCategory(source.category);
    return [{ id, text: t('budgets.moveNote', { amount: formatMoney(amount), name }) }];
  });
  if (lines.length === 0) return null;
  return (
    <View style={styles.lines}>
      {lines.map(({ id, text }) => (
        <AppText key={id} variant="detailMuted">
          {text}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { gap: gap.inline, paddingHorizontal: margin.row },
});
