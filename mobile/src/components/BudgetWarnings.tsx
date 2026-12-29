import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { partsOf } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useSyncWarned } from '@/hooks/syncWarned';
import { formatDate, t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

const SEPARATOR = ',';
const NEAR = 80;

type PeriodBudget = NonNullable<ReturnType<typeof usePeriodBudgets>['data']>['budgets'][number];

export const warnedParams = (warnings: readonly { category: { id: string } }[]) => ({
  warned: warnings.map(({ category }) => category.id).join(SEPARATOR) || undefined,
});

export function BudgetWarnings() {
  const { warned } = useLocalSearchParams<{ warned?: string }>();
  const router = useRouter();
  const sync = useSyncWarned();
  const ids = [...new Set([...(warned?.split(SEPARATOR) ?? []), ...sync.ids])];
  const close = () => {
    sync.clear();
    if (warned) router.setParams(warnedParams([]));
  };
  return ids.length > 0 ? <Warnings ids={ids} onClose={close} /> : null;
}

function titleOf({ category, use }: PeriodBudget) {
  const name = nameOfCategory(category);
  return use.percentage === null
    ? t('budgets.warningOver', { name })
    : t('budgets.warning', { name, percentage: use.percentage });
}

function rowOf({ use }: PeriodBudget) {
  const amount =
    use.excess.amount > 0
      ? t('budgets.excess', { amount: formatMoney(use.excess) })
      : t('budgets.left', { amount: formatMoney(use.left) });
  return use.percentage === null ? amount : `${use.percentage}% · ${amount}`;
}

function Warnings({ ids, onClose }: { ids: readonly string[]; onClose: () => void }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { data } = usePeriodBudgets();
  const shown = ids.flatMap((id) => {
    const found = data?.budgets.find(({ category }) => category.id === id);
    const percentage = found?.use.percentage;
    return found && (percentage === null || (percentage ?? 0) >= NEAR) ? [found] : [];
  });
  const [first] = shown;
  const isSingle = shown.length === 1;

  let title: string | undefined;
  let text: string | undefined;
  if (data && first && isSingle) {
    const { excess, left } = first.use;
    title = titleOf(first);
    text =
      excess.amount > 0
        ? t('budgets.warningExcess', { amount: formatMoney(excess) })
        : t('budgets.warningLeft', {
            amount: formatMoney(left),
            date: formatDate(partsOf(data.period.end), 'dayMonth'),
          });
  } else if (first) {
    title = t('budgets.warningMany', { total: shown.length });
    text = t('budgets.warningManyText');
  }
  const spoken = isSingle
    ? [title, text]
    : [title, ...shown.map((budget) => `${nameOfCategory(budget.category)}, ${rowOf(budget)}`)];
  const label = spoken.filter(Boolean).join('. ');
  useAnnouncement(label, { saysFirst: true });

  if (!first) return null;
  const open = (categoryId: string) =>
    router.navigate({ pathname: '/budgets/[categoryId]', params: { categoryId } });
  return (
    <View style={[styles.card, { backgroundColor: colors.warm }]}>
      <View accessible accessibilityLiveRegion="polite" style={styles.message}>
        <Icon name="warning" color="late" />
        <View style={styles.texts}>
          <AppText variant="bodyLabel">{title}</AppText>
          <AppText variant="detailMuted">{text}</AppText>
        </View>
      </View>
      {!isSingle &&
        shown.map((budget) => (
          <Pressable
            key={budget.category.id}
            accessibilityRole="button"
            accessibilityLabel={`${nameOfCategory(budget.category)}, ${rowOf(budget)}`}
            onPress={() => open(budget.category.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.texts}>
              <AppText variant="bodyLead">{nameOfCategory(budget.category)}</AppText>
              <AppText variant="detailCaption">{rowOf(budget)}</AppText>
            </View>
            <Icon name="forward" color="ink" />
          </Pressable>
        ))}
      <View style={styles.actions}>
        {isSingle && (
          <Action label={t('budgets.seeCategory')} onPress={() => open(first.category.id)} />
        )}
        <Action label={t('common.close')} onPress={onClose} />
      </View>
    </View>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <AppText variant="detailStrong" style={styles.actionLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    paddingHorizontal: inset.row,
    paddingVertical: gap.inline,
  },
  message: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    paddingVertical: gap.inline,
  },
  texts: { flex: 1 },
  row: { minHeight: touchTarget, flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    columnGap: margin.button,
  },
  action: { minHeight: touchTarget, minWidth: touchTarget, justifyContent: 'center' },
  actionLabel: { textDecorationLine: 'underline' },
  pressed: { opacity: 0.8 },
});
