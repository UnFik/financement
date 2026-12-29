import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { Notice } from '@/components/Notice';
import { PairCard } from '@/components/PairCard';
import { recordText } from '@/components/recordText';
import type { JoinQuestion } from '@/data/sync/join';
import { useJoinQuestion, useMergeRecords } from '@/hooks/queries/useSyncState';
import { useSync } from '@/hooks/SyncProvider';
import { useGoTo } from '@/hooks/useGoTo';
import { useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import { SyncGate, type SyncView } from './SyncGate';

export function OpenedScreen() {
  return <SyncGate>{(view) => <Opened {...view} />}</SyncGate>;
}

function Opened({ status: { state }, count }: SyncView) {
  const [merged, setMerged] = useState<JoinQuestion | null>(null);
  const { data: question, error } = useJoinQuestion();
  const isOver = state !== 'join_question' && state !== 'active';
  useGoTo(isOver ? '/account/sync' : null);

  if (error) throw error;
  if (isOver) return null;
  if (state === 'active') {
    return merged ? <Merged counts={merged} count={count} /> : <JustOpened count={count} />;
  }
  if (!question) return <Opening />;
  return <Join question={question} onMerge={setMerged} />;
}

function Opening() {
  const leave = useLeaveAccount();
  const { colors } = useTheme();
  const { activity, syncNow } = useSync();
  const { isRunning, trouble } = activity;
  const isStopped = !isRunning && trouble !== null;
  return (
    <AccountPage
      header={t('sync.lockedHeader')}
      onBack={leave}
      picture={trouble === 'no_internet' ? 'syncOffline' : 'locked'}
      title={t('sync.opening')}
      text={t('sync.openingText')}
      footer={
        <Button
          label={t(isStopped ? 'sync.openingRetry' : 'sync.openingBusy')}
          variant="second"
          isBusy={!isStopped}
          onPress={() => void syncNow()}
        />
      }
    >
      {isStopped ? (
        <Notice kind="warning" text={t('sync.openingWaits')} />
      ) : (
        [0, 1, 2].map((row) => (
          <View key={row} style={styles.row}>
            <View style={[styles.tile, { backgroundColor: colors.key }]} />
            <View style={styles.lines}>
              <View style={[styles.line, styles.long, { backgroundColor: colors.key }]} />
              <View style={[styles.line, styles.short, { backgroundColor: colors.key }]} />
            </View>
          </View>
        ))
      )}
    </AccountPage>
  );
}

function JustOpened({ count }: { count: number }) {
  const leave = useLeaveAccount();
  return (
    <AccountPage
      header={t('sync.lockedHeader')}
      onBack={leave}
      picture="syncDone"
      title={t('sync.opened')}
      text={count > 0 ? t('sync.openedText', { count }) : t('sync.openedTextNone')}
      footer={<Button label={t('account.home')} onPress={leave} />}
    />
  );
}

interface JoinProps {
  question: JoinQuestion;
  onMerge: (question: JoinQuestion) => void;
}

function Join({ question, onMerge }: JoinProps) {
  const leave = useLeaveAccount();
  const { syncNow } = useSync();
  const merge = useMergeRecords();
  const cancel = () => {
    if (!merge.isPending) leave();
  };
  return (
    <AccountPage
      header={t('sync.joinHeader')}
      onBack={cancel}
      picture="join"
      title={t('sync.joinTitle')}
      text={t('sync.joinText')}
      problem={merge.error}
      footer={
        <>
          <Button
            label={t('sync.joinYes')}
            isBusy={merge.isPending}
            onPress={() => {
              onMerge(question);
              merge.send(undefined, { onSuccess: () => void syncNow() });
            }}
          />
          <Button
            label={t('common.cancel')}
            variant="second"
            isDisabled={merge.isPending}
            onPress={cancel}
          />
        </>
      }
    >
      <PairCard
        values={[
          { label: t('sync.joinOnPhone'), value: recordText(question.onPhone) },
          { label: t('sync.joinInAccount'), value: recordText(question.inAccount) },
        ]}
      />
      {merge.error && (
        <Notice kind="error" title={t('sync.joinFailed')} text={t('sync.joinFailedEffect')} />
      )}
      <InfoCard text={t('sync.joinInfo')} />
    </AccountPage>
  );
}

function Merged({ counts, count }: { counts: JoinQuestion; count: number }) {
  const leave = useLeaveAccount();
  const { onPhone: own, inAccount: account } = counts;
  const isSum = own + account === count;
  return (
    <AccountPage
      header={t('sync.joinHeader')}
      onBack={leave}
      picture="syncDone"
      title={count > 0 ? t('sync.joinDone', { count }) : t('sync.joinDonePlain')}
      text={isSum && count > 0 ? t('sync.joinDoneText', { own, account }) : undefined}
      footer={<Button label={t('sync.done')} onPress={leave} />}
    />
  );
}

const TILE = 44;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: gap.stack, paddingHorizontal: margin.row, paddingVertical: 6 },
  tile: { width: TILE, height: TILE, borderRadius: radius.tile },
  lines: { flex: 1, gap: gap.inline, justifyContent: 'center' },
  line: { height: gap.stack, borderRadius: inset.row },
  long: { width: '60%' },
  short: { width: '35%' },
});
