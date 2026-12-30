import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { BottomMenu, type MenuPage } from '@/components/BottomMenu';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { addDays } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { useWaitingBudgets } from '@/hooks/queries/budgetQuestionData';
import { usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { useCategories } from '@/hooks/queries/useCategories';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { billStatus, isFromBills, limitLine } from './billBudgetTexts';
import { BudgetCard } from './BudgetCard';
import { BudgetSummary } from './BudgetSummary';
import { amountLine, isOver } from './budgetTexts';
import { DoneNotice } from './DoneNotice';
import { FromBills, type FromBillsRow } from './FromBills';
import { MoveCover } from './MoveCover';
import { MoveNotes } from './MoveNotes';
import { periodParam } from './periodParam';
import { PeriodSwitch } from './PeriodSwitch';
import { useAmountlessDues } from './useAmountlessDues';

const menuPages = {
  home: '/',
  budgets: '/budgets',
  bills: '/bills',
  reports: '/later/reports',
} as const satisfies Record<MenuPage, string>;

export function BudgetsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ period?: string }>();
  const { data, error } = usePeriodBudgets(periodParam(params.period));
  const waiting = useWaitingBudgets();
  const openQuestion = useOpenQuestion();
  const bills = useAmountlessDues(data?.period);
  const categories = useCategories();
  const today = useToday();
  const failed = error ?? bills.error ?? categories.error;
  if (failed) throw failed;

  const budgets = data?.budgets ?? [];
  const withLimit = budgets.filter((budget) => !isFromBills(budget));
  const amountless = [
    ...(categories.data?.expense ?? []),
    ...(categories.data?.archived ?? []),
  ].filter(
    ({ id }) => bills.amountless.has(id) && !budgets.some(({ category }) => category.id === id),
  );
  const open = (categoryId: string) => {
    if (!data) return;
    const question = waiting.limit(categoryId, data.period.start);
    if (question) {
      openQuestion({ type: question.type, id: question.id, from: 'budgets' });
    } else {
      router.navigate({
        pathname: '/budgets/[categoryId]',
        params: { categoryId, period: data.period.start },
      });
    }
  };
  const isWaiting = (categoryId: string) =>
    data !== undefined && waiting.limit(categoryId, data.period.start) !== undefined;
  const billRows: FromBillsRow[] = [
    ...budgets.filter(isFromBills).map((budget) => ({
      category: budget.category,
      status: billStatus(budget.dues, today),
      used: t('budgets.spentOf', { amount: formatMoney(budget.use.used) }),
      limit: limitLine(budget),
      excess: isOver(budget.use) ? amountLine(budget.use) : null,
      isWaiting: isWaiting(budget.category.id),
      onPress: () => open(budget.category.id),
    })),
    ...amountless.map((category) => ({
      category,
      status: billStatus(bills.amountless.get(category.id)!, today),
      used: null,
      limit: t('budgets.emptyTitle'),
      excess: null,
      isWaiting: false,
      onPress: () => open(category.id),
    })),
  ];

  const openLimit = () =>
    data && router.navigate({ pathname: '/budgets/limit', params: { period: data.period.start } });
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={t('budgets.title')}
        lead={{
          icon: 'calendar',
          label: t('budgets.startDay'),
          onPress: () => router.navigate('/start-day'),
        }}
        action={
          data?.canChange ? { icon: 'add', label: t('budgets.add'), onPress: openLimit } : undefined
        }
      />
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        {data && !bills.isLoading && (
          <>
            <PeriodSwitch
              period={data.period}
              canGoNext={data.period.start !== data.next.start}
              onPrevious={() =>
                router.setParams({
                  period: addDays(data.period.start, -1),
                  done: undefined,
                  warned: undefined,
                  chosen: undefined,
                  gone: undefined,
                })
              }
              onNext={() =>
                router.setParams({
                  period: addDays(data.period.end, 1),
                  done: undefined,
                  warned: undefined,
                  chosen: undefined,
                  gone: undefined,
                })
              }
            />
            <DoneNotice period={data.period} budgets={data.budgets} />
            <BudgetWarnings />
            {budgets.length === 0 && amountless.length === 0 ? (
              data.canChange ? (
                <EmptyState
                  title={t('budgets.emptyTitle')}
                  text={t('budgets.emptyText')}
                  action={{ label: t('budgets.setLimit'), onPress: openLimit }}
                />
              ) : (
                <AppText variant="titleSection" accessibilityRole="header" style={styles.empty}>
                  {t('budgets.emptyTitle')}
                </AppText>
              )
            ) : (
              <>
                {budgets.length > 0 && <BudgetSummary total={data.total} />}
                <View style={styles.cards}>
                  {withLimit.map((budget) => (
                    <BudgetCard
                      key={budget.category.id}
                      budget={budget}
                      isWaiting={isWaiting(budget.category.id)}
                      onPress={() => open(budget.category.id)}
                    />
                  ))}
                </View>
                <MoveNotes budgets={data.budgets} period={data.period} />
                {data.period.start === data.current.start && (
                  <MoveCover budgets={data.budgets} period={data.period} />
                )}
                <FromBills total={data.fromBills} rows={billRows} />
              </>
            )}
          </>
        )}
      </ScrollView>
      <BottomMenu
        current="budgets"
        labels={{
          home: t('home.title'),
          budgets: t('home.budgets'),
          add: t('home.addRecord'),
          bills: t('home.bills'),
          reports: t('home.reports'),
        }}
        onSelect={(page) => {
          if (page === 'home') router.dismissTo('/');
          else if (page !== 'budgets') router.navigate(menuPages[page]);
        }}
        onAdd={() => router.navigate('/records/new')}
      />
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
    gap: gap.stack,
    paddingBottom: inset.page,
  },
  cards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: gap.inline,
    paddingHorizontal: margin.card,
  },
  empty: { textAlign: 'center', paddingVertical: inset.page },
});
