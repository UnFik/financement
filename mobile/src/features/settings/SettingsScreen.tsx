import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import type { IconName } from '@/components/Icon';
import type { IconTone } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { PageHeader } from '@/components/PageHeader';
import { TestNotice } from '@/components/TestNotice';
import type { Account } from '@/data/server/accountRepository';
import { waitingPeriods } from '@/domain/bills/routines';
import { selectedStartDay } from '@/domain/period';
import { useAccount } from '@/hooks/queries/useAccount';
import { useCategories } from '@/hooks/queries/useCategories';
import { useWaitingBudgets } from '@/hooks/queries/budgetQuestionData';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';
import { useRoutines } from '@/hooks/queries/useRoutines';
import { useStartDayHistory } from '@/hooks/queries/useStartDay';
import { useSyncStatus } from '@/hooks/queries/useSyncState';
import { useReminderSettings } from '@/hooks/useReminders';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, radius, useTheme } from '@/theme';

type LaterRow = 'aiFeatures' | 'dataInfo' | 'import' | 'receiptPhotos' | 'security';

type AccountPagePath = '/account/data' | '/account/security';

function accountTexts(account: Account | null, isSyncActive: boolean) {
  if (!account) return { title: t('settings.account'), detail: t('settings.accountText') };
  if (account.endReason === 'account_deleted') {
    return { title: t('settings.account'), detail: t('settings.accountDeleted') };
  }
  if (account.endReason) return { title: account.email, detail: t('settings.accountEnded') };
  return {
    title: account.email,
    detail: t(isSyncActive ? 'settings.accountSync' : 'settings.accountNoSync'),
  };
}

function accountPage(account: Account | null) {
  if (!account) return '/account/sign-in';
  return account.isEmailProved && !account.endReason ? '/account/sync' : '/account';
}

export function SettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: categories } = useCategories();
  const { data: account, error: accountError } = useAccount();
  const { data: sync, error: syncError } = useSyncStatus();
  const { data: startDays, error: startDayError } = useStartDayHistory();
  const waiting = useWaitingBudgets().startDay;
  const openQuestion = useOpenQuestion();
  const today = useToday();
  const { data: routines = [], error: routineError } = useRoutines();
  const waitingRecords = routines.flatMap((routine) => waitingPeriods(routine, today)).length;
  const { data: reminders, error: reminderError } = useReminderSettings();
  const permission = reminders?.isAvailable
    ? t(reminders.isAllowed ? 'reminders.allowed' : 'reminders.refused')
    : undefined;
  const isRefused = reminders?.isAvailable === true && !reminders.isAllowed;
  const startDayText =
    startDays && t('settings.startDayValue', { day: selectedStartDay(startDays) });
  const error = accountError ?? syncError ?? startDayError ?? routineError ?? reminderError;
  if (error) throw error;
  const isSignedIn = account != null && account.endReason === null;

  const later = (part: LaterRow, icon: IconName, tone: IconTone, page?: AccountPagePath) => (
    <ListRow
      title={t(`settings.${part}`)}
      detail={page ? undefined : t('settings.laterStage')}
      icon={icon}
      tone={tone}
      hasArrow
      onPress={() => router.navigate(page ?? `/later/${part}`)}
    />
  );

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('settings.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.account, { backgroundColor: colors.surface }]}>
          {account !== undefined && sync !== undefined && (
            <ListRow
              {...accountTexts(account, sync.state === 'active')}
              icon="profile"
              hasArrow
              onPress={() => router.navigate(accountPage(account))}
            />
          )}
        </View>
        <TestNotice />
        <Group title={t('settings.groupRecords')}>
          <ListRow
            title={t('settings.startDay')}
            detail={waiting ? undefined : startDayText}
            mark={waiting && t('syncQuestions.mark')}
            amount={waiting && startDayText}
            icon="calendar"
            tone="lilac"
            hasArrow
            onPress={() =>
              waiting
                ? openQuestion({ type: waiting.type, id: waiting.id, from: 'start' })
                : router.navigate('/start-day')
            }
          />
          <ListRow
            title={t('settings.notifications')}
            detail={permission}
            icon={isRefused ? 'bellOff' : 'bell'}
            tone={isRefused ? 'orange' : 'lilac'}
            hasArrow
            onPress={() => router.navigate('/notifications')}
          />
          <ListRow
            title={t('settings.categories')}
            detail={
              categories &&
              t('settings.activeCategories', {
                count: categories.expense.length + categories.income.length,
              })
            }
            icon="category"
            hasArrow
            onPress={() => router.navigate('/categories')}
          />
          <ListRow
            title={t('settings.recurring')}
            detail={
              waitingRecords > 0
                ? t('settings.waitingRoutines', { count: waitingRecords })
                : undefined
            }
            icon="clock"
            tone="orange"
            hasArrow
            onPress={() => router.navigate('/routines')}
          />
          {later('import', 'income', 'mint')}
        </Group>
        <Group title={t('settings.groupPhotos')}>
          {later('aiFeatures', 'star', 'lilac')}
          {later('receiptPhotos', 'camera', 'lilac')}
        </Group>
        <Group title={t('settings.groupData')}>
          {later('security', 'profile', 'orange', isSignedIn ? '/account/security' : undefined)}
          {later('dataInfo', 'records', 'mint', isSignedIn ? '/account/data' : undefined)}
        </Group>
      </ScrollView>
    </SafeAreaView>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <AppText variant="bodyHeading" accessibilityRole="header" style={styles.heading}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingVertical: inset.row,
  },
  account: { borderRadius: radius.card, marginHorizontal: margin.card },
  heading: { paddingHorizontal: margin.row, paddingVertical: gap.inline },
});
