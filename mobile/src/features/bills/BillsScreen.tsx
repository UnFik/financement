import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { BottomMenu, type MenuPage } from '@/components/BottomMenu';
import { Card } from '@/components/Card';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { EmptyState } from '@/components/EmptyState';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SectionHeading } from '@/components/SectionHeading';
import type { DueState } from '@/domain/bills/dueStates';
import { formatMoney } from '@/domain/money';
import { useBills } from '@/hooks/queries/useBills';
import { useCategories } from '@/hooks/queries/useCategories';
import { useAreRemindersBlocked } from '@/hooks/useReminders';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { lateLine, upcomingLine } from './billTexts';
import { billGroups, type BillRow } from './billViews';
import { LatePayButton } from './pay/LatePayButton';

const menuPages = {
  home: '/',
  budgets: '/budgets',
  bills: '/bills',
  reports: '/later/reports',
} as const satisfies Record<MenuPage, string>;

const amountOf = ({ left }: DueState) => (left ? formatMoney(left) : undefined);

export function BillsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const { data, error } = useBills();
  const categories = useCategories();
  const areRemindersBlocked = useAreRemindersBlocked();
  if (error) throw error;
  if (categories.error) throw categories.error;

  const allCategories = categories.data
    ? [...categories.data.expense, ...categories.data.archived]
    : [];
  const iconOf = (categoryId: string | null) => {
    const name = allCategories.find(({ id }) => id === categoryId)?.icon;
    const icon = name && isCategoryIconName(name) ? name : 'category';
    return { icon, tone: categoryIconTones[icon] };
  };

  const groups = data && billGroups(data.bills, today, data.history);
  const add = () => router.navigate('/bills/new');
  const open = (id: string, key?: string) =>
    router.navigate({ pathname: '/bills/[id]', params: key ? { id, key } : { id } });
  const row = ({ bill, due }: BillRow, line: string, isLate = false) => (
    <ListRow
      {...iconOf(due.categoryId)}
      title={due.name}
      detail={line}
      detailColor={isLate ? 'late' : 'muted'}
      amount={amountOf(due)}
      onPress={() => open(bill.id, due.key)}
    />
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={t('bills.title')}
        action={
          data?.bills.length ? { icon: 'add', label: t('bills.add'), onPress: add } : undefined
        }
      />
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <BudgetWarnings />
        {data?.bills.length === 0 && (
          <EmptyState
            title={t('bills.emptyTitle')}
            text={t('bills.emptyText')}
            action={{ label: t('bills.add'), onPress: add }}
          />
        )}
        {groups && data.bills.length > 0 && (
          <>
            <View
              accessible
              accessibilityLabel={`${t('bills.unpaid')}, ${formatMoney(groups.unpaid)}`}
              style={styles.total}
            >
              <AppText variant="detailMuted" color="muted">
                {t('bills.unpaid')}
              </AppText>
              <AmountText variant="titlePage">{formatMoney(groups.unpaid)}</AmountText>
            </View>
            {areRemindersBlocked && (
              <Notice
                kind="warning"
                icon="bellOff"
                title={t('reminders.offTitle')}
                text={t('reminders.offText')}
              />
            )}
            {groups.late.map((item) => (
              <Card key={`${item.bill.id} ${item.due.key}`} background="warm">
                {row(item, lateLine(item.due, today), true)}
                <LatePayButton {...item} />
              </Card>
            ))}
            {groups.upcoming.length > 0 && (
              <View style={styles.group}>
                <SectionHeading title={t('bills.upcoming')} />
                {groups.upcoming.map((item) => (
                  <View key={`${item.bill.id} ${item.due.key}`}>
                    {row(item, upcomingLine(item.bill, item.due, today))}
                  </View>
                ))}
              </View>
            )}
            {[
              { title: t('bills.stopped'), bills: groups.stopped },
              { title: t('bills.finished'), bills: groups.finished },
            ].map(
              (group) =>
                group.bills.length > 0 && (
                  <View key={group.title} style={styles.group}>
                    <SectionHeading title={group.title} />
                    {group.bills.map(({ bill, name }) => (
                      <ListRow
                        key={bill.id}
                        {...iconOf(bill.values.terms.at(-1)!.category_id)}
                        title={name}
                        hasArrow
                        onPress={() => open(bill.id)}
                      />
                    ))}
                  </View>
                ),
            )}
            <InfoCard
              icon="bell"
              title={t('bills.reminderTitle')}
              text={`${t('bills.reminderWhere')}\n${t('bills.reminderPrivacy')}`}
            />
          </>
        )}
      </ScrollView>
      <BottomMenu
        current="bills"
        labels={{
          home: t('home.title'),
          budgets: t('home.budgets'),
          add: t('home.addRecord'),
          bills: t('home.bills'),
          reports: t('home.reports'),
        }}
        onSelect={(page) => {
          if (page === 'home') router.dismissTo('/');
          else if (page !== 'bills') router.navigate(menuPages[page]);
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
  total: { alignItems: 'center', gap: gap.inline, paddingHorizontal: margin.card },
  group: { gap: gap.inline },
});
