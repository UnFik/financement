import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/EmptyState';
import { t } from '@/i18n';

export function RecordMissing() {
  const router = useRouter();
  return (
    <EmptyState
      picture="search"
      title={t('recordEntry.savedMissing')}
      text={t('recordEntry.savedMissingText')}
      action={{
        label: t('recordHistory.openList'),
        onPress: () => router.dismissTo('/records'),
      }}
    />
  );
}
