import { useRouter } from 'expo-router';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { Notice } from '@/components/Notice';
import { QrCard } from '@/components/QrCard';
import type { JoinQr } from '@/data/sync/openRecords';
import { useJoinQr, useJoinQrCheck } from '@/hooks/queries/useSyncState';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { FailurePage } from './FailurePage';
import { OpenGate } from './OpenGate';
import { causeText, useCause } from './syncErrors';

export function OpenByQrScreen() {
  return (
    <OpenGate>
      <OpenByQr />
    </OpenGate>
  );
}

function OpenByQr() {
  const goBack = useBack();
  const { data: qr, error, isFetching, refetch } = useJoinQr();
  if (error) {
    return (
      <FailurePage
        header={t('sync.lockedQr')}
        error={error}
        title={t('sync.qrFailed')}
        effect={t('sync.openFailedEffect')}
        isBusy={isFetching}
        onRetry={() => void refetch()}
        onBack={goBack}
      />
    );
  }
  if (!qr || qr === 'open') return <QrPage qr={null} isMaking />;
  return (
    <CheckedQr key={qr.expiresAt} qr={qr} isMaking={isFetching} onNew={() => void refetch()} />
  );
}

interface CheckedQrProps {
  qr: JoinQr;
  isMaking: boolean;
  onNew: () => void;
}

function CheckedQr({ qr, isMaking, onNew }: CheckedQrProps) {
  const causeOf = useCause();
  const { data, error } = useJoinQrCheck(qr.text, !isMaking);
  const isOld = data === 'not_valid';
  return (
    <QrPage
      qr={qr}
      isMaking={isMaking}
      isOld={isOld}
      problem={error && !isOld ? t('sync.qrOffline', { cause: causeText(causeOf(error)) }) : null}
      onNew={onNew}
    />
  );
}

interface QrPageProps {
  qr: JoinQr | null;
  isMaking: boolean;
  isOld?: boolean;
  problem?: string | null;
  onNew?: () => void;
}

function QrPage({ qr, isMaking, isOld = false, problem, onNew }: QrPageProps) {
  const router = useRouter();
  const goBack = useBack();
  return (
    <AccountPage
      header={t('sync.lockedQr')}
      onBack={goBack}
      title={t(isOld ? 'sync.qrOld' : qr ? 'sync.qrTitle' : 'sync.qrMaking')}
      text={t(isOld ? 'sync.qrOldText' : 'sync.qrText')}
      footer={
        <>
          {isOld && onNew && <Button label={t('sync.qrNew')} isBusy={isMaking} onPress={onNew} />}
          <Button
            label={t('sync.qrUseCode')}
            variant="text"
            onPress={() => router.replace('/account/sync/open/code')}
          />
        </>
      }
    >
      <QrCard
        text={qr?.text ?? null}
        isOld={isOld}
        label={t(isOld ? 'sync.qrOld' : 'sync.qrLabel')}
      />
      {problem && <Notice kind="warning" text={problem} />}
      <InfoCard text={t(isOld ? 'sync.qrOldInfo' : 'sync.qrInfo')} />
    </AccountPage>
  );
}
