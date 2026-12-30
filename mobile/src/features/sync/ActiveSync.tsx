import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import type { AccountPictureName } from '@/components/AccountPicture';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { recordText } from '@/components/recordText';
import type { SyncProblem, SyncStatus } from '@/data/sync/status';
import type { SyncActivity } from '@/data/sync/syncSchedule';
import { useSync } from '@/hooks/SyncProvider';
import { useQuestions } from '@/hooks/queries/useQuestions';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useBack } from '@/hooks/useLeaveAccount';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { billRow } from './billViews';
import { budgetRow } from './budgetViews';
import { QuestionList, questionsHeadline } from './QuestionList';
import { showQuestion } from './questionVersions';
import { SignOutRow } from './SignOutRow';
import { SyncCard } from './SyncCard';
import { changeText } from './syncTexts';

interface Headline {
  readonly picture?: AccountPictureName;
  readonly title: string;
  readonly text: string;
  readonly info?: string;
}

function problemHeadline({ kind, phoneName }: SyncProblem): Headline {
  const phone = phoneName ?? t('sync.otherPhone');
  switch (kind) {
    case 'damaged':
      return {
        picture: 'attention',
        title: t('sync.damaged'),
        text: t('sync.damagedText'),
        info: t('sync.damagedInfo'),
      };
    case 'missing':
      return {
        picture: 'attention',
        title: t('sync.missing'),
        text: t('sync.missingText', { phone }),
        info: t('sync.missingInfo', { phone }),
      };
    case 'fork':
      return {
        picture: 'attention',
        title: t('sync.fork'),
        text: t('sync.forkText', { phone }),
        info: t('sync.forkInfo'),
      };
    case 'too_large':
      return {
        picture: 'attention',
        title: t('sync.tooLarge'),
        text: t('sync.tooLargeText'),
        info: t('sync.tooLargeInfo'),
      };
  }
}

function headlineOf(
  { lastSyncAt, unsentCount, problems }: SyncStatus,
  { trouble, reason }: SyncActivity,
  isSending: boolean,
  count: number,
): Headline {
  if (isSending) {
    return {
      picture: 'syncing',
      title: t('sync.activeSending'),
      text: t('sync.activeSendingText'),
    };
  }
  const [problem] = problems;
  if (problem) return problemHeadline(problem);
  if (trouble === 'no_internet') {
    return {
      picture: 'syncOffline',
      title:
        lastSyncAt === null
          ? t('sync.startWaiting', { records: recordText(count) })
          : t('sync.activeOffline'),
      text: t('sync.activeOfflineText'),
    };
  }
  if (reason === 'server_busy') {
    return { picture: 'noAnswer', title: t('sync.activeBusy'), text: t('sync.activeBusyText') };
  }
  if (trouble === 'server_not_reached') {
    return {
      picture: 'noAnswer',
      title: t('sync.activeServer'),
      text: t('sync.activeServerText'),
    };
  }
  if (trouble === 'refused') {
    return {
      picture: 'attention',
      title: t('sync.activeRefused'),
      text: t('sync.activeRefusedText'),
    };
  }
  if (unsentCount > 0 || lastSyncAt === null) {
    return {
      picture: 'upload',
      title: t('sync.activeWaiting', { count: unsentCount }),
      text: t('sync.activeWaitingText'),
    };
  }
  return { picture: 'syncDone', title: t('sync.activeSynced'), text: t('sync.activeSyncedText') };
}

export function ActiveSync({ status, count }: { status: SyncStatus; count: number }) {
  const router = useRouter();
  const goBack = useBack();
  const { activity, syncNow } = useSync();
  const [asks, setAsks] = useState<'no' | 'running' | 'done'>('no');
  const isOffline = activity.trouble === 'no_internet';
  const isSending =
    !isOffline &&
    (asks === 'running' ||
      (activity.isRunning && (status.unsentCount > 0 || status.lastSyncAt === null)));
  const today = useToday();
  const { data, error, isFetching, isFetchedAfterMount } = useQuestions();
  if (error) throw error;
  const questions = data?.questions.map((question) => showQuestion(question, data, today)) ?? [];
  const budgets = data?.budget.questions.map((question) => budgetRow(question, data)) ?? [];
  const bills = data?.bills.map((entry) => billRow(entry, data, today)) ?? [];
  const hasQuestions = questions.length + budgets.length + bills.length > 0;
  const settled = headlineOf(status, activity, isSending, count);
  const isReading = isFetching && !hasQuestions && settled.picture === 'syncDone';
  const state = isReading ? headlineOf(status, activity, true, count) : settled;
  const headline: Headline = hasQuestions
    ? questionsHeadline(questions, [...budgets, ...bills], isOffline)
    : state;
  const isTrouble = !isSending && !isOffline && (status.problems.length > 0 || activity.trouble);
  useAnnouncement(asks === 'no' ? undefined : headline.title);

  if (!isFetchedAfterMount) return null;

  const startSync = async () => {
    if (asks === 'running') return;
    setAsks('running');
    await syncNow().finally(() => setAsks('done'));
  };
  return (
    <AccountPage
      header={t('sync.title')}
      onBack={goBack}
      picture={headline.picture}
      title={headline.title}
      text={headline.text}
    >
      {hasQuestions && isTrouble && <Notice kind="warning" title={state.title} text={state.text} />}
      {hasQuestions && <QuestionList questions={questions} budgets={budgets} bills={bills} />}
      <SyncCard lastSyncAt={status.lastSyncAt} value={changeText(status.unsentCount)} />
      {state.info && <InfoCard text={state.info} />}
      <View style={styles.button}>
        <Button
          label={t(isSending ? 'sync.sending' : 'sync.syncNow')}
          variant="second"
          isBusy={isSending}
          onPress={() => void startSync()}
        />
      </View>
      <View>
        <ListRow
          title={t('sync.rowCode')}
          detail={t('sync.rowCodeText')}
          icon="lock"
          tone="orange"
          hasArrow
          onPress={() => router.navigate('/account/sync/code')}
        />
        <ListRow
          title={t('sync.rowPhones')}
          detail={t('sync.rowPhonesText')}
          icon="phone"
          tone="lilac"
          hasArrow
          onPress={() => router.navigate('/account/sync/phones')}
        />
        <ListRow
          title={t('sync.rowStop')}
          detail={t('sync.rowStopText')}
          icon="server"
          hasArrow
          onPress={() => router.navigate('/account/sync/stop')}
        />
        <SignOutRow status={status} detail={t('sync.rowSignOutText')} />
      </View>
    </AccountPage>
  );
}

const styles = StyleSheet.create({ button: { paddingHorizontal: margin.button } });
