import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { balanceText } from '@/components/balanceText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { BottomMenu, type MenuPage } from '@/components/BottomMenu';
import { ListRow } from '@/components/ListRow';
import { PageHeader } from '@/components/PageHeader';
import { RefundRow, rowsOf } from '@/components/RecordDays';
import { RecordRow, shownRecordId } from '@/components/RecordRow';
import { SectionHeading } from '@/components/SectionHeading';
import { TestNotice } from '@/components/TestNotice';
import { typeUnlessInName } from '@/components/walletDetail';
import { walletIcons } from '@/components/WalletPicker';
import { formatMoney } from '@/domain/money';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { useIsSignedIn } from '@/hooks/queries/useAccount';
import { useCurrentPeriod } from '@/hooks/queries/useCurrentPeriod';
import { useIntroduction } from '@/hooks/queries/useIntroduction';
import { useHasRecords, usePeriodTotals, useRecords } from '@/hooks/queries/useRecords';
import { useSyncStatus } from '@/hooks/queries/useSyncState';
import { useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { useBillDues } from '@/hooks/useBillDues';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, radius, useTheme } from '@/theme';
import { ComingBills } from './ComingBills';
import { DataWarning } from './DataWarning';
import { FirstRecordHint } from './FirstRecordHint';
import { MonthSummary } from './MonthSummary';
import { NeedsAttention } from './NeedsAttention';
import { NoRecords } from './NoRecords';
import { PhoneNotices } from './PhoneNotices';
import { WeekRow } from './WeekRow';
import { homeBills } from './homeBills';
import { fixedNames } from './homeTexts';

const menuPages = {
  home: '/',
  budgets: '/budgets',
  bills: '/bills',
  reports: '/later/reports',
} as const satisfies Record<MenuPage, string>;

export function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const waiting = useWaiting('record');
  const today = useToday();
  const wallets = useWallets();
  const hasRecords = useHasRecords();
  const introduction = useIntroduction();
  const isSignedIn = useIsSignedIn();
  const sync = useSyncStatus();
  const current = useCurrentPeriod(today);
  const totals = usePeriodTotals(current.period);
  const records = useRecords({ period: { start: today, end: today } }, fixedNames());
  const billDues = useBillDues();

  const error =
    wallets.error ??
    hasRecords.error ??
    introduction.error ??
    current.error ??
    totals.error ??
    records.error ??
    billDues.error ??
    sync.error;
  if (error) throw error;

  const openRecords = () => router.navigate('/records');
  const isReady = wallets.data && introduction.data && totals.data && records.data;
  const day = records.data?.days.find(({ date }) => date === today);
  const isEmpty = hasRecords.data === false;
  const bills =
    billDues.bills && billDues.history
      ? homeBills(billDues.bills, today, billDues.history)
      : undefined;
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={t('home.title')}
        action={{
          icon: 'profile',
          label: t('home.settings'),
          onPress: () => router.navigate('/settings'),
        }}
      />
      <View style={styles.page}>
        {isReady && hasRecords.data !== undefined && (
          <FlatList
            data={rowsOf(day?.records ?? [], day?.refunds)}
            keyExtractor={(item) => ('refund' in item ? item.refund.id : item.record.id)}
            renderItem={({ item }) =>
              'refund' in item ? (
                <RefundRow refund={item.refund} />
              ) : (
                <RecordRow
                  {...item}
                  isWaiting={waiting.has(shownRecordId(item.record))}
                  onOpen={openRecords}
                />
              )
            }
            ListHeaderComponent={
              <View style={styles.header}>
                <MonthSummary
                  balance={personalBalance(wallets.data)}
                  totals={isEmpty ? undefined : totals.data}
                  period={current.period}
                  onPress={() => router.navigate('/wallets')}
                />
                {bills?.week && <WeekRow days={bills.week} today={today} />}
                <BudgetWarnings />
                {sync.data && <PhoneNotices notices={sync.data.notices} />}
                {bills && <NeedsAttention late={bills.late} today={today} />}
                {isEmpty && (
                  <View style={[styles.wallets, { backgroundColor: colors.surface }]}>
                    {wallets.data.map(({ id, name, type, balance }) => (
                      <ListRow
                        key={id}
                        title={name}
                        detail={typeUnlessInName({ name, type })}
                        amount={balanceText(type, balance)}
                        icon={walletIcons[type]}
                      />
                    ))}
                  </View>
                )}
                {isEmpty && <NoRecords title={t('home.emptyTitle')} text={t('home.emptyText')} />}
                {introduction.data.showsDataWarning && isSignedIn === false && (
                  <DataWarning onPress={() => router.navigate('/account/new')} />
                )}
                <TestNotice />
                {!isEmpty && (
                  <SectionHeading
                    title={t('home.today')}
                    detail={
                      day?.total
                        ? t('home.dayMoneyOut', { amount: formatMoney(day.total, 'never') })
                        : undefined
                    }
                    onPress={openRecords}
                  />
                )}
              </View>
            }
            ListFooterComponent={
              bills && <ComingBills items={bills.coming} total={bills.comingTotal} today={today} />
            }
            ListEmptyComponent={
              isEmpty ? undefined : (
                <NoRecords title={t('home.emptyDayTitle')} text={t('home.emptyDayText')} />
              )
            }
            contentContainerStyle={styles.content}
          />
        )}
      </View>
      {isEmpty && <FirstRecordHint />}
      <BottomMenu
        current="home"
        labels={{
          home: t('home.title'),
          budgets: t('home.budgets'),
          add: t('home.addRecord'),
          bills: t('home.bills'),
          reports: t('home.reports'),
        }}
        onSelect={(page) => {
          if (page !== 'home') router.navigate(menuPages[page]);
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
    paddingBottom: inset.page,
  },
  header: { gap: gap.stack, paddingTop: gap.stack },
  wallets: { borderRadius: radius.card, marginHorizontal: margin.card },
});
