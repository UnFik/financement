import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { InputError } from '@/domain/records/inputError';
import { t } from '@/i18n';

const errorTexts = {
  amount_out_of_range: 'routines.errorAmountRange',
  category_archived: 'routines.errorCategoryArchived',
  category_not_found: 'routines.errorCategoryGone',
  period_not_waiting: 'routines.errorNotWaiting',
  routine_not_found: 'routines.errorGone',
  wallet_archived: 'routines.errorWalletArchived',
  wallet_not_found: 'routines.errorWalletGone',
} as const satisfies Partial<Record<DomainErrorCode, string>>;

const hasText = (code: DomainErrorCode): code is keyof typeof errorTexts => code in errorTexts;

const textKeyOf = (error: Error | null) =>
  error instanceof DomainError && hasText(error.code)
    ? errorTexts[error.code]
    : 'recordEntry.saveFailedText';

export const isPeriodGone = (error: Error | null) =>
  error instanceof DomainError &&
  (error.code === 'period_not_waiting' || error.code === 'routine_not_found');

interface RoutineFailedProps {
  error: Error | null;
  onRetry: () => void;
  onClose: () => void;
}

export function RoutineFailed({ error, onRetry, onClose }: RoutineFailedProps) {
  return (
    <ConfirmSheet
      isOpen={error !== null && !(error instanceof InputError)}
      icon="warning"
      question={t('recordEntry.saveFailed')}
      effect={t(textKeyOf(error))}
      confirmLabel={t('common.retry')}
      cancelLabel={t('common.back')}
      onConfirm={onRetry}
      onCancel={onClose}
    />
  );
}
