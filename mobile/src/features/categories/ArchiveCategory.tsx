import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Notice } from '@/components/Notice';
import { SaveFailed } from '@/components/SaveFailed';
import type { Category } from '@/data/types';
import { hasErrorCode } from '@/domain/errors';
import { useArchiveCategory } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';
import { nameOf } from './categoryRows';

const LAST_TEXTS = { expense: 'categories.lastExpense', income: 'categories.lastIncome' } as const;

export function ArchiveCategory({ category }: { category: Category }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const { mutate, reset, error, isPending } = useArchiveCategory(() =>
    router.dismissTo('/categories'),
  );
  const name = nameOf(category);
  const refusal = hasErrorCode(error, 'last_active_category')
    ? t(LAST_TEXTS[category.type], { name })
    : hasErrorCode(error, 'category_in_bill')
      ? t('categories.inBill', { name })
      : undefined;
  const archive = () => mutate(category.id, { onError: () => setIsAsking(false) });

  return (
    <>
      {refusal && <Notice kind="error" text={refusal} />}
      <Button
        label={t('categories.archive')}
        variant="text"
        onPress={() => {
          reset();
          setIsAsking(true);
        }}
      />
      <ConfirmSheet
        isOpen={isAsking}
        icon="archive"
        question={t('categories.archiveQuestion', { name })}
        effect={t('categories.archiveText')}
        confirmLabel={t('categories.archiveConfirm')}
        cancelLabel={t('common.cancel')}
        isBusy={isPending}
        onConfirm={archive}
        onCancel={() => setIsAsking(false)}
      />
      <SaveFailed error={refusal ? null : error} onRetry={archive} onClose={reset} />
    </>
  );
}
