import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { AccountPage } from '@/components/AccountPage';
import type { AccountPictureName } from '@/components/AccountPicture';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { useFindOutcome } from '@/hooks/queries/useNewCode';
import { t } from '@/i18n';
import type { RemovedPhone } from './codeTexts';
import type { StepsEnd } from './NewCodeSteps';

interface CodeEndProps {
  end: StepsEnd;
  phone: RemovedPhone | null;
  onEnd: (end: StepsEnd) => void;
  onRetry: () => void;
  onLeave: () => void;
}

interface EndTexts {
  readonly picture: AccountPictureName;
  readonly title: string;
  readonly text: string;
  readonly notes: ReactNode;
}

const Warning = ({ text }: { text: string }) => <InfoCard icon="warning" tone="late" text={text} />;

function endOfCode(end: StepsEnd): EndTexts {
  switch (end) {
    case 'new_code':
    case 'code_only':
      return {
        picture: 'syncDone',
        title: t('syncPhones.codeDone'),
        text: t('syncPhones.codeDoneText'),
        notes: <InfoCard text={t('syncPhones.codeDoneInfo')} />,
      };
    case 'unsure':
      return {
        picture: 'noAnswer',
        title: t('syncPhones.codeUnsure'),
        text: t('syncPhones.codeUnsureText'),
        notes: null,
      };
    case 'other_change':
    case 'phone_gone':
      return {
        picture: 'attention',
        title: t('syncPhones.codeSame'),
        text: t('syncPhones.codeChanged'),
        notes: <InfoCard text={t('syncPhones.codeChangedInfo')} />,
      };
    case 'old_code':
    case 'offline': {
      const isOffline = end === 'offline';
      const cause = t(isOffline ? 'syncPhones.codeOffline' : 'syncPhones.codeStopped');
      return {
        picture: isOffline ? 'syncOffline' : 'attention',
        title: t('syncPhones.codeSame'),
        text: `${cause} ${t('syncPhones.codeKeepOld')}`,
        notes: <InfoCard text={t('syncPhones.codeNotShown')} />,
      };
    }
  }
}

function endOfRemoval(
  end: Exclude<StepsEnd, 'code_only'>,
  { name: phone }: RemovedPhone,
): EndTexts {
  switch (end) {
    case 'new_code':
      return {
        picture: 'syncDone',
        title: t('syncPhones.removeDone', { phone }),
        text: t('syncPhones.removeDoneText'),
        notes: (
          <>
            <InfoCard icon="lock" text={t('syncPhones.removeDoneCode')} />
            <InfoCard text={t('syncPhones.removeDonePassword')} />
          </>
        ),
      };
    case 'unsure':
      return {
        picture: 'noAnswer',
        title: t('syncPhones.removeUnsure', { phone }),
        text: t('syncPhones.codeUnsureText'),
        notes: null,
      };
    case 'phone_gone':
      return {
        picture: 'attention',
        title: t('syncPhones.removeDone', { phone }),
        text: t('syncPhones.removeOther'),
        notes: <Warning text={t('syncPhones.removeOtherCode')} />,
      };
    case 'other_change':
      return {
        picture: 'attention',
        title: t('syncPhones.removeFailed', { phone }),
        text: t('syncPhones.codeChanged'),
        notes: <Warning text={t('syncPhones.codeChangedInfo')} />,
      };
    case 'old_code':
    case 'offline': {
      const isOffline = end === 'offline';
      const cause = t(isOffline ? 'syncPhones.codeOffline' : 'syncPhones.codeStopped');
      return {
        picture: isOffline ? 'syncOffline' : 'attention',
        title: t('syncPhones.removeFailed', { phone }),
        text: `${cause} ${t('syncPhones.removeFailedText')}`,
        notes: <Warning text={t('syncPhones.removeKeepOld')} />,
      };
    }
  }
}

export function CodeEnd({ end, phone, onEnd, onRetry, onLeave }: CodeEndProps) {
  const router = useRouter();
  const check = useFindOutcome();
  const isRemoval = phone !== null && end !== 'code_only';
  const { picture, title, text, notes } = isRemoval ? endOfRemoval(end, phone) : endOfCode(end);
  const isDone = end === 'new_code' || end === 'code_only';
  const done = <Button label={t('sync.done')} onPress={onLeave} />;
  const second = () => {
    if (isDone) {
      return phone ? null : (
        <Button
          label={t('syncPhones.checkPhones')}
          variant="text"
          onPress={() => router.navigate('/account/sync/phones')}
        />
      );
    }
    if (end === 'phone_gone') {
      return (
        <Button
          label={t('syncPhones.removeOtherMake')}
          variant="text"
          onPress={() => router.dismissTo('/account/sync/code')}
        />
      );
    }
    return <Button label={t('common.back')} variant="text" onPress={onLeave} />;
  };
  const first = () => {
    if (isDone || end === 'phone_gone') return done;
    if (end === 'unsure') {
      return (
        <Button
          label={t('syncPhones.codeCheckAgain')}
          isBusy={check.isPending}
          onPress={() => check.send(phone?.id, { onSuccess: onEnd })}
        />
      );
    }
    return <Button label={t('common.retry')} onPress={onRetry} />;
  };
  return (
    <AccountPage
      header={t(phone ? 'sync.rowPhones' : 'sync.codeHeader')}
      onBack={onLeave}
      picture={picture}
      title={title}
      text={text}
      footer={
        <>
          {first()}
          {second()}
        </>
      }
    >
      {notes}
    </AccountPage>
  );
}
