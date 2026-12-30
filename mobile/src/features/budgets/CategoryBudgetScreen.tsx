import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { DayHeading } from '@/components/RecordDays';
import { RecordRow } from '@/components/RecordRow';
import { offersLimit, warningLevel } from '@/domain/bills/billLimits';
import { formatMoney } from '@/domain/money';
import { partsOf } from '@/domain/localDate';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useBudgetRecords, usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { useCategories } from '@/hooks/queries/useCategories';
import { useToday } from '@/hooks/useToday';
import { formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { isFromBills } from './billBudgetTexts';
import { budgetDays } from './budgetDays';
import { isOver } from './budgetTexts';
import { CategoryCard } from './CategoryCard';
import { NoLimitCard } from './NoLimitCard';
import { PeriodBills } from './PeriodBills';
import { periodParam } from './periodParam';
import { ThresholdList } from './ThresholdList';
import { sourceOffer } from './moveView';
import { useAmountlessDues } from './useAmountlessDues';

export function CategoryBudgetScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const params = useLocalSearchParams<{ categoryId: string; period?: string }>();
  const periodStart = periodParam(params.period);
  const budgets = usePeriodBudgets(periodStart);
  const records = useBudgetRecords(params.categoryId, periodStart);
  const data = budgets.data;
  const bills = useAmountlessDues(data?.period);
  const categories = useCategories();
  const failed = budgets.error ?? records.error ?? bills.error ?? categories.error;
  if (failed) throw failed;

  const budget = data?.budgets.find(({ category }) => category.id === params.categoryId);
  const amountless = bills.amountless.get(params.categoryId) ?? [];
  if (data && !budget && !bills.isLoading && amountless.length === 0) {
    return <Redirect href="/budgets" />;
  }
  const category =
    budget?.category ??
    [...(categories.data?.expense ?? []), ...(categories.data?.archived ?? [])].find(
      ({ id }) => id === params.categoryId,
    );
  const dues = budget?.dues ?? amountless;
  const isOverBills = budget !== undefined && offersLimit(budget.rule);
  const openLimit = () =>
    data &&
    router.navigate({
      pathname: '/budgets/limit',
      params: { period: data.period.start, category: params.categoryId },
    });

  const openRecord = (id: string) => router.navigate({ pathname: '/records/[id]', params: { id } });
  const info = () => {
    if (!data || !budget) return null;
    if (!data.canChange) return t('budgets.pastInfo');
    const isCurrent = data.period.start === data.current.start;
    if (isCurrent && isOverBills) return t('budgets.onlyBillsOver');
    const isOwnOver = !isFromBills(budget) && isOver(budget.use);
    if (isCurrent && isOwnOver && !sourceOffer(data.budgets, params.categoryId)) {
      return t('budgets.noSourceHere', { amount: formatMoney(budget.use.excess) });
    }
    if (budget.use.cameBack.amount > 0 && !isOver(budget.use)) return t('budgets.cameBackInfo');
    return null;
  };
  const note = info();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={category ? nameOfCategory(category) : t('budgets.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {data && category && (budget || amountless.length > 0) && records.data && (
        <SectionList
          sections={budgetDays(records.data)}
          keyExtractor={({ value }) => ('record' in value ? value.record.id : value.id)}
          contentContainerStyle={styles.content}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            <View style={styles.header}>
              {budget ? (
                <CategoryCard budget={budget} />
              ) : (
                <NoLimitCard category={category} dues={amountless} />
              )}
              <PeriodBills
                category={category}
                budget={budget}
                dues={dues}
                period={data.period}
                current={data.current}
                wasPaidBefore={bills.wasPaidBefore}
              />
              {note && <Notice text={note} />}
              {data.period.start === data.current.start &&
                budget &&
                (!budget.rule.isOnlyBills || warningLevel(budget.rule) !== 'below') && (
                  <ThresholdList categoryId={params.categoryId} />
                )}
            </View>
          }
          renderSectionHeader={({ section: { date, total } }) => (
            <DayHeading
              title={
                date === today
                  ? t('recordHistory.today')
                  : formatDay(partsOf(date), partsOf(today), 'shortWeekday')
              }
              total={total}
            />
          )}
          renderItem={({ item }) =>
            item.type === 'record' ? (
              <RecordRow
                record={item.value.record}
                shownAmount={item.value.shownAmount}
                onOpen={openRecord}
              />
            ) : (
              <ListRow
                icon="back"
                tone="mint"
                title={item.value.name}
                detail={t('budgets.refundDetail', { wallet: item.value.wallet.name })}
                amount={formatMoney(item.value.shownAmount, 'always')}
                onPress={() =>
                  router.navigate({
                    pathname: '/records/[id]/refunds/[refundId]',
                    params: { id: item.value.expenseId, refundId: item.value.id },
                  })
                }
              />
            )
          }
          ListFooterComponent={
            data.canChange && budget && (!isFromBills(budget) || isOverBills) ? (
              <View style={styles.footer}>
                <Button
                  label={t(isOverBills ? 'budgets.add' : 'budgets.edit')}
                  variant={isOverBills ? 'main' : 'text'}
                  onPress={openLimit}
                />
              </View>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingBottom: inset.page,
  },
  header: { gap: gap.stack },
  footer: { paddingHorizontal: margin.button, paddingTop: inset.row },
});
