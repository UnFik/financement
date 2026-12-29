import { useLocalSearchParams, useRouter } from 'expo-router';
import { Notice } from '@/components/Notice';
import type { Period } from '@/domain/period';
import { t } from '@/i18n';
import { periodLabel } from './budgetTexts';

export type Done = 'saved' | 'copied';

export function DoneNotice({ period }: { period: Period }) {
  const router = useRouter();
  const { done } = useLocalSearchParams<{ done?: Done }>();
  if (!done) return null;
  const values = { period: periodLabel(period) };
  return (
    <Notice
      kind="success"
      title={t(done === 'saved' ? 'budgets.saved' : 'budgets.copied')}
      text={t(done === 'saved' ? 'budgets.savedText' : 'budgets.copiedText', values)}
      action={{
        label: t('common.close'),
        onPress: () => router.setParams({ done: undefined }),
      }}
    />
  );
}
