import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { SaveFailed } from '@/components/SaveFailed';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { categoryUse } from '@/domain/budgets/moveLimit';
import { formatMoney } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useSaveMove } from '@/hooks/queries/useBudgets';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { MoveSheet } from './MoveSheet';
import { coverOffer } from './moveView';

interface MoveCoverProps {
  budgets: readonly PeriodBudget[];
  period: Period;
}

export function MoveCover({ budgets, period }: MoveCoverProps) {
  const router = useRouter();
  const moving = useSaveMove();
  const [isOpen, setIsOpen] = useState(false);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const { offer, largest } = coverOffer(budgets);
  const names = new Map(budgets.map(({ category }) => [category.id, nameOfCategory(category)]));
  const source =
    offer?.sources.find(({ categoryId }) => categoryId === sourceId) ?? offer?.firstSource;

  const move = () => {
    if (!offer || !source) return;
    moving.send(
      {
        targetCategoryId: offer.categoryId,
        sourceCategoryId: source.categoryId,
        amount: offer.amount,
      },
      {
        onSuccess: ({ isMoved, warnings }) => {
          setIsOpen(false);
          setIsStale(!isMoved);
          if (isMoved) {
            router.setParams({ done: 'moved', removed: undefined, ...warnedParams(warnings) });
          }
        },
      },
    );
  };

  return (
    <View style={styles.cover}>
      {isStale && <Notice kind="warning" text={t('budgets.moveChanged')} />}
      {offer ? (
        <View style={styles.inset}>
          <Button
            label={t('budgets.cover', {
              amount: formatMoney(offer.amount),
              name: names.get(offer.firstSource.categoryId) ?? '',
            })}
            onPress={() => {
              setSourceId(null);
              setIsStale(false);
              setIsOpen(true);
            }}
          />
        </View>
      ) : (
        largest && (
          <AppText variant="detailMuted" color="muted" style={styles.note}>
            {t('budgets.noSource', { amount: formatMoney(categoryUse(largest).excess) })}
          </AppText>
        )
      )}
      {offer && source && (
        <MoveSheet
          isOpen={isOpen && !moving.error}
          budgets={budgets}
          offer={offer}
          sourceId={source.categoryId}
          period={period}
          isBusy={moving.isPending}
          onSelect={setSourceId}
          onConfirm={move}
          onClose={() => setIsOpen(false)}
        />
      )}
      <SaveFailed error={moving.error} onRetry={move} onClose={moving.reset} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { gap: gap.stack },
  inset: { paddingHorizontal: margin.button },
  note: { textAlign: 'center', paddingHorizontal: margin.button },
});
