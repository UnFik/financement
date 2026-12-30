import { StyleSheet, View } from 'react-native';
import { periodLabel } from '@/components/periodNames';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { ChoiceRow } from '@/components/ChoiceSheet';
import { Sheet } from '@/components/Sheet';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import {
  categoryUse,
  limitOf,
  moveLimit,
  type CategoryBudget,
  type MoveOffer,
} from '@/domain/budgets/moveLimit';
import { amountToGive } from '@/domain/bills/billLimits';
import { formatMoney } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { toCategoryBudgets } from './moveView';

interface MoveSheetProps {
  isOpen: boolean;
  budgets: readonly PeriodBudget[];
  offer: MoveOffer;
  sourceId: string;
  period: Period;
  isBusy: boolean;
  onSelect: (categoryId: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function MoveSheet({
  isOpen,
  budgets,
  offer,
  sourceId,
  period,
  isBusy,
  onSelect,
  onConfirm,
  onClose,
}: MoveSheetProps) {
  const before = toCategoryBudgets(budgets);
  const after = moveLimit(before, offer.categoryId, sourceId);
  const categories = new Map(budgets.map(({ category }) => [category.id, category]));
  const nameOf = (id: string) => {
    const category = categories.get(id);
    return category ? nameOfCategory(category) : '';
  };
  const amount = formatMoney(offer.amount);
  const hasBills = budgets.some(({ rule }) => rule.unpaid.amount > 0);
  const kept = budgets.filter(
    ({ category, rule }) =>
      rule.unpaid.amount > 0 &&
      category.id !== offer.categoryId &&
      !offer.sources.some(({ categoryId }) => categoryId === category.id),
  );
  const detailOf = (source: CategoryBudget) => {
    const rule = budgets.find(({ category }) => category.id === source.categoryId)?.rule;
    return hasBills && rule
      ? t('budgets.canGiveAmount', { amount: formatMoney(amountToGive(rule)) })
      : t('budgets.left', { amount: formatMoney(categoryUse(source).left) });
  };
  const close = () => {
    if (!isBusy) onClose();
  };
  const change = (id: string, isSource: boolean) => {
    const from = before.find(({ categoryId }) => categoryId === id);
    const to = after?.find(({ categoryId }) => categoryId === id);
    return from && to ? <Change name={nameOf(id)} from={from} to={to} isSource={isSource} /> : null;
  };
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={close}
      outside={{ label: t('common.close'), onPress: close }}
    >
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {t('budgets.moveTitle')}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {t('budgets.movePeriod', { amount, period: periodLabel(period) })}
        </AppText>
        {kept.length > 0 && (
          <AppText variant="detailMuted" color="muted" style={styles.center}>
            {t('budgets.billMoneyStays')}
          </AppText>
        )}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('budgets.moveSource')}>
        {offer.sources.map((source) => {
          const category = categories.get(source.categoryId);
          const icon =
            category && isCategoryIconName(category.icon) ? category.icon : ('category' as const);
          return (
            <ChoiceRow
              key={source.categoryId}
              choice={{
                value: source.categoryId,
                title: nameOf(source.categoryId),
                detail: detailOf(source),
                icon,
                tone: categoryIconTones[icon],
              }}
              isSelected={source.categoryId === sourceId}
              onPress={() => onSelect(source.categoryId)}
            />
          );
        })}
        {kept.map(({ category, rule }) => {
          const icon = isCategoryIconName(category.icon) ? category.icon : ('category' as const);
          return (
            <ChoiceRow
              key={category.id}
              choice={{
                value: category.id,
                title: nameOfCategory(category),
                disabledReason: t('budgets.forBills', { amount: formatMoney(rule.unpaid) }),
                icon,
                tone: categoryIconTones[icon],
              }}
              isSelected={false}
              onPress={() => undefined}
            />
          );
        })}
      </View>
      {change(offer.categoryId, false)}
      {change(sourceId, true)}
      <AppText variant="detailCaption" style={styles.center}>
        {t('budgets.moveTotal')}
      </AppText>
      <View style={styles.texts}>
        <Button label={t('budgets.moveConfirm', { amount })} isBusy={isBusy} onPress={onConfirm} />
        <Button label={t('common.cancel')} variant="text" isDisabled={isBusy} onPress={close} />
      </View>
    </Sheet>
  );
}

interface ChangeProps {
  name: string;
  from: CategoryBudget;
  to: CategoryBudget;
  isSource: boolean;
}

function Change({ name, from, to, isSource }: ChangeProps) {
  const use = categoryUse(to);
  const percentage = use.percentage ?? 0;
  return (
    <Card>
      <AppText variant="detailStrong">{name}</AppText>
      <AppText variant="detailCaption">
        {t('budgets.moveFromTo', {
          before: formatMoney(limitOf(from)),
          after: formatMoney(limitOf(to)),
        })}
      </AppText>
      <AppText variant="detailCaption" color="muted">
        {isSource
          ? t('budgets.moveNewUse', { percentage, amount: formatMoney(use.left) })
          : t('budgets.moveNewPercentage', { percentage })}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center', paddingHorizontal: margin.button },
});
