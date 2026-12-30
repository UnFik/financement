import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { BottomMenu, type MenuPage } from '@/components/BottomMenu';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { addDays } from '@/domain/localDate';
import { useWaitingBudgets } from '@/hooks/queries/budgetQuestionData';
import { usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { BudgetCard } from './BudgetCard';
import { BudgetSummary } from './BudgetSummary';
import { DoneNotice } from './DoneNotice';
import { MoveCover } from './MoveCover';
import { MoveNotes } from './MoveNotes';
import { periodParam } from './periodParam';
import { PeriodSwitch } from './PeriodSwitch';

const menuPages = {
  home: '/',
  budgets: '/budgets',
  bills: '/later/bills',
  reports: '/later/reports',
} as const satisfies Record<MenuPage, string>;

export function BudgetsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ period?: string }>();
  const { data, error } = usePeriodBudgets(periodParam(params.period));
  const waiting = useWaitingBudgets();
  const openQuestion = useOpenQuestion();
  if (error) throw error;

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
        {data && (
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
            {data.budgets.length === 0 ? (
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
                <BudgetSummary total={data.total} />
                <View style={styles.cards}>
                  {data.budgets.map((budget) => {
                    const question = waiting.limit(budget.category.id, data.period.start);
                    return (
                      <BudgetCard
                        key={budget.category.id}
                        budget={budget}
                        isWaiting={question !== undefined}
                        onPress={() =>
                          question
                            ? openQuestion({
                                type: question.type,
                                id: question.id,
                                from: 'budgets',
                              })
                            : router.navigate({
                                pathname: '/budgets/[categoryId]',
                                params: {
                                  categoryId: budget.category.id,
                                  period: data.period.start,
                                },
                              })
                        }
                      />
                    );
                  })}
                </View>
                <MoveNotes budgets={data.budgets} period={data.period} />
                {data.period.start === data.current.start && (
                  <MoveCover budgets={data.budgets} period={data.period} />
                )}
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
