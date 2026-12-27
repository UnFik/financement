import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/EmptyState';
import { t } from '@/i18n';

export function CategoryNotFound() {
  const router = useRouter();
  return (
    <EmptyState
      picture="search"
      title={t('categories.notFound')}
      text={t('categories.notFoundText')}
      action={{
        label: t('categories.backToList'),
        onPress: () => router.dismissTo('/categories'),
      }}
    />
  );
}
