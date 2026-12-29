import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';

export function LockedPage() {
  const router = useRouter();
  const goBack = useBack();
  const leave = useLeaveAccount();
  return (
    <AccountPage
      header={t('sync.lockedHeader')}
      onBack={goBack}
      picture="locked"
      title={t('sync.lockedTitle')}
      text={t('sync.lockedText')}
      footer={<Button label={t('sync.notNow')} variant="text" onPress={leave} />}
    >
      <View>
        <ListRow
          title={t('sync.lockedQr')}
          detail={t('sync.lockedQrText')}
          icon="phone"
          hasArrow
          onPress={() => router.navigate('/account/sync/open/qr')}
        />
        <ListRow
          title={t('sync.lockedCode')}
          detail={t('sync.lockedCodeText')}
          icon="lock"
          tone="orange"
          hasArrow
          onPress={() => router.navigate('/account/sync/open/code')}
        />
        <ListRow
          title={t('sync.lockedLost')}
          detail={t('sync.lockedLostText')}
          icon="warning"
          tone="rose"
          hasArrow
          onPress={() => router.navigate('/account/sync/open/lost')}
        />
      </View>
    </AccountPage>
  );
}
