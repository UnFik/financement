import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { ListRow } from '@/components/ListRow';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { AccountPage } from '@/components/AccountPage';
import { RowGroup } from '@/components/RowGroup';
import { SessionGate } from './SessionGate';
import { useBack } from '@/hooks/useLeaveAccount';

export function DataScreen() {
  return <SessionGate>{() => <DataRows />}</SessionGate>;
}

function DataRows() {
  const router = useRouter();
  const goBack = useBack();
  const openLater = () => router.navigate('/account/later/dataInfo');
  return (
    <AccountPage header={t('account.dataTitle')} onBack={goBack}>
      <RowGroup title={t('account.dataGroupCopy')}>
        <ListRow
          title={t('account.dataExport')}
          detail={t('settings.laterStage')}
          icon="records"
          tone="mint"
          hasArrow
          onPress={openLater}
        />
      </RowGroup>
      <RowGroup title={t('account.dataGroupDelete')}>
        <ListRow
          title={t('account.dataDeleteLocal')}
          detail={t('settings.laterStage')}
          icon="phone"
          tone="orange"
          hasArrow
          onPress={openLater}
        />
        <ListRow
          title={t('account.dataDeleteAccount')}
          detail={t('account.dataAccount')}
          icon="delete"
          tone="rose"
          hasArrow
          onPress={() => router.navigate('/account/delete')}
        />
      </RowGroup>
      <AppText variant="detailCaption" color="muted" style={styles.footer}>
        {t('account.dataFooter')}
      </AppText>
    </AccountPage>
  );
}

const styles = StyleSheet.create({ footer: { paddingHorizontal: margin.row } });
