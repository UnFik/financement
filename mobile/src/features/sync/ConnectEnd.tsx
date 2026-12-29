import { useRouter } from 'expo-router';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { t } from '@/i18n';

export type ConnectResult = 'done' | 'wrong' | 'offline' | 'unsure';

interface ConnectEndProps {
  end: ConnectResult;
  email: string;
  onScan: () => void;
  onLeave: () => void;
}

const parts = {
  done: {
    picture: 'syncDone',
    title: 'syncPhones.connectDone',
    text: 'syncPhones.connectDoneText',
  },
  wrong: { picture: 'attention', title: 'syncPhones.qrWrong', text: 'syncPhones.qrWrongText' },
  offline: {
    picture: 'syncOffline',
    title: 'syncPhones.connectFailed',
    text: 'syncPhones.connectOffline',
  },
  unsure: {
    picture: 'noAnswer',
    title: 'syncPhones.connectUnsure',
    text: 'syncPhones.connectUnsureText',
  },
} as const;

export function ConnectEnd({ end, email, onScan, onLeave }: ConnectEndProps) {
  const router = useRouter();
  const { picture, title, text } = parts[end];
  const isDone = end === 'done';
  return (
    <AccountPage
      header={t('syncPhones.connect')}
      onBack={onLeave}
      picture={picture}
      title={t(title)}
      text={t(text)}
      footer={
        isDone ? (
          <Button label={t('sync.done')} onPress={onLeave} />
        ) : (
          <>
            <Button label={t('syncPhones.scanAgain')} onPress={onScan} />
            {end === 'unsure' ? (
              <Button
                label={t('syncPhones.checkPhones')}
                variant="text"
                onPress={() => router.dismissTo('/account/sync/phones')}
              />
            ) : (
              <Button label={t('common.back')} variant="text" onPress={onLeave} />
            )}
          </>
        )
      }
    >
      {end === 'wrong' && <InfoCard text={t('syncPhones.qrWrongInfo', { email })} />}
      {end === 'offline' && <InfoCard text={t('syncPhones.connectFailedInfo')} />}
    </AccountPage>
  );
}
