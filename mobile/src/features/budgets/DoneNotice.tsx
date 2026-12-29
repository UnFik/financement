import { useLocalSearchParams, useRouter } from 'expo-router';
import { periodLabel } from '@/components/periodNames';
import { Notice } from '@/components/Notice';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { formatMoney } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useCategories } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';

export type Done = 'saved' | 'copied' | 'removed' | 'moved';

export function DoneNotice({
  period,
  budgets,
}: {
  period: Period;
  budgets: readonly PeriodBudget[];
}) {
  const router = useRouter();
  const { done, removed, chosen } = useLocalSearchParams<{
    done?: Done;
    removed?: string;
    chosen?: string;
  }>();
  const { data: categories } = useCategories();
  const selected = budgets.find(({ category }) => category.id === chosen);
  if (selected) {
    return (
      <Notice
        kind="success"
        title={t('syncBudgets.chosen')}
        text={`${nameOfCategory(selected.category)} ${formatMoney(selected.use.limit)}`}
        action={{
          label: t('common.close'),
          onPress: () => router.setParams({ chosen: undefined }),
        }}
      />
    );
  }
  if (!done) return null;
  const category = [...(categories?.expense ?? []), ...(categories?.archived ?? [])].find(
    ({ id }) => id === removed,
  );
  if (done === 'removed' && !category) return null;
  const values = { period: periodLabel(period) };
  const texts = {
    saved: () => [t('budgets.saved'), t('budgets.savedText', values)] as const,
    copied: () => [t('budgets.copied'), t('budgets.copiedText', values)] as const,
    moved: () => [t('budgets.moved'), t('budgets.moveTotal')] as const,
    removed: () =>
      [
        t('budgets.removed', { name: category ? nameOfCategory(category) : '' }),
        t('budgets.removedText'),
      ] as const,
  };
  const [title, text] = texts[done]();
  return (
    <Notice
      kind="success"
      title={title}
      text={text}
      action={{
        label: t('common.close'),
        onPress: () => router.setParams({ done: undefined, removed: undefined }),
      }}
    />
  );
}
