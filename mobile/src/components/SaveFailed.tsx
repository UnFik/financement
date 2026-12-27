import { InputError } from '@/domain/records/inputError';
import { t } from '@/i18n';
import { ConfirmSheet } from './ConfirmSheet';

interface SaveFailedProps {
  error: Error | null;
  onRetry: () => void;
  onClose: () => void;
}

export function SaveFailed({ error, onRetry, onClose }: SaveFailedProps) {
  return (
    <ConfirmSheet
      isOpen={error !== null && !(error instanceof InputError)}
      icon="warning"
      question={t('recordEntry.saveFailed')}
      effect={t('recordEntry.saveFailedText')}
      confirmLabel={t('common.retry')}
      cancelLabel={t('common.back')}
      onConfirm={onRetry}
      onCancel={onClose}
    />
  );
}
