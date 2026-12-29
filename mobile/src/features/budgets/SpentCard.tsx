import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { formatMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { BudgetBar } from '@/components/BudgetBar';
import { amountLine, isOver } from './budgetTexts';

export function SpentCard({ use }: { use: BudgetUse }) {
  const color = isOver(use) ? 'alert' : 'ink';
  return (
    <Card>
      {use.percentage !== null && (
        <AppText variant="detailStrong" color={color}>
          {t(isOver(use) ? 'budgets.spentOver' : 'budgets.spent', { percentage: use.percentage })}
        </AppText>
      )}
      <BudgetBar use={use} />
      <AppText variant="detailCaption">
        {t('budgets.spentAmount', { amount: formatMoney(use.used) })}
      </AppText>
      <AppText variant="detailCaption" color={color}>
        {amountLine(use)}
      </AppText>
    </Card>
  );
}

export function SpentWithoutLimit({ used }: { used: Money }) {
  return (
    <Card>
      <AppText variant="detailCaption">
        {t('budgets.spentWithoutLimit', { amount: formatMoney(used) })}
      </AppText>
    </Card>
  );
}
